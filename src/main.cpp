#include <DHTesp.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <math.h>
#include <string.h>

const int PIN_MQ2 = 34;
const int PIN_DHT = 15;
const int PIN_FLAME_SIM = 27;
const int PIN_BUZZER = 25;
const int PIN_OLED_SDA = 21;
const int PIN_OLED_SCL = 22;

// Thresholds are starting values; MQ-2 readings depend on the module and warm-up.
const int GAS_WARN_ABS = 300;
const int GAS_DANGER_ABS = 2200;
const int GAS_WARN_DELTA = 150;
const int GAS_DANGER_DELTA = 450;
const float TEMP_WARN_C = 33.0f;
const float TEMP_DANGER_C = 35.0f;

const unsigned long GAS_SAMPLE_PERIOD_MS = 40;
const unsigned long DHT_SAMPLE_PERIOD_MS = 2100; // DHT22 is limited to about one sample every 2 s
const unsigned long DISPLAY_PERIOD_MS = 250;
const unsigned long ALERT_PAGE_PERIOD_MS = 2200;
const unsigned long SERIAL_PERIOD_MS = 1000;
const unsigned long WARN_BEEP_PERIOD_MS = 900;
const unsigned long WARN_BEEP_ON_MS = 180;

DHTesp dht;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

unsigned long lastGasSampleMs = 0;
unsigned long lastDhtSampleMs = 0;
unsigned long lastDisplayMs = 0;
unsigned long lastAlertPageMs = 0;
unsigned long lastSerialMs = 0;
uint8_t alertPageIndex = 0;
int buzzerPatternMode = 0; // 0=off, 1=warning, 2=danger
unsigned long buzzerPatternStartedMs = 0;
int gasSamples[5] = {0, 0, 0, 0, 0};
uint8_t gasSampleIndex = 0;
uint8_t gasSampleCount = 0;
int gasAdc = 0;
float gasBaseline = NAN;
float temperatureC = NAN;
float humidityPct = NAN;
bool flame = false;
bool oledReady = false;
bool buzzerOutputOn = false;
bool automaticAlarmEnabled = true;
bool manualBuzzerTest = false;
bool forceBuzzerOn = false;
unsigned long manualBuzzerUntilMs = 0;
char serialCommandBuffer[24] = {0};
uint8_t serialCommandLength = 0;

void updateGasSample() {
  gasSamples[gasSampleIndex] = analogRead(PIN_MQ2);
  gasSampleIndex = (gasSampleIndex + 1) % 5;
  if (gasSampleCount < 5) ++gasSampleCount;

  long total = 0;
  for (uint8_t i = 0; i < gasSampleCount; ++i) total += gasSamples[i];
  gasAdc = (int)(total / gasSampleCount);
}

bool gasWarning() {
  const float rise = isnan(gasBaseline) ? 0.0f : gasAdc - gasBaseline;
  return gasAdc >= GAS_WARN_ABS || rise >= GAS_WARN_DELTA;
}

bool gasDanger() {
  const float rise = isnan(gasBaseline) ? 0.0f : gasAdc - gasBaseline;
  return gasAdc >= GAS_DANGER_ABS || rise >= GAS_DANGER_DELTA;
}

void updateBuzzer(bool danger, bool warning) {
  // Active buzzer: only HIGH/LOW is used; HIGH is the strongest GPIO drive available.
  const unsigned long now = millis();
  const int mode = automaticAlarmEnabled ? (danger ? 2 : (warning ? 1 : 0)) : 0;
  if (mode != buzzerPatternMode) {
    buzzerPatternMode = mode;
    buzzerPatternStartedMs = now;
  }

  bool buzzerOn = forceBuzzerOn;
  if (!buzzerOn && manualBuzzerTest && static_cast<int32_t>(now - manualBuzzerUntilMs) < 0) {
    buzzerOn = true;
  } else if (static_cast<int32_t>(now - manualBuzzerUntilMs) >= 0) {
    manualBuzzerTest = false;
  }
  if (!buzzerOn && mode == 1) {
    // WASPADA: three short beeps, then a longer pause.
    const unsigned long phase = (now - buzzerPatternStartedMs) % 1200UL;
    buzzerOn = phase < 130UL || (phase >= 260UL && phase < 390UL) ||
               (phase >= 520UL && phase < 650UL);
  } else if (!buzzerOn && mode == 2) {
    // BAHAYA: urgent doublets with a clear pause between pairs.
    const unsigned long phase = (now - buzzerPatternStartedMs) % 1800UL;
    buzzerOn = phase < 260UL || (phase >= 370UL && phase < 520UL) ||
               (phase >= 900UL && phase < 1160UL) ||
               (phase >= 1270UL && phase < 1420UL);
  }

  if (buzzerOn != buzzerOutputOn) {
    buzzerOutputOn = buzzerOn;
    digitalWrite(PIN_BUZZER, buzzerOn ? HIGH : LOW);
  }
}

void handleSerialCommands() {
  while (Serial.available() > 0) {
    const char ch = static_cast<char>(Serial.read());
    if (ch == '\r') continue;
    if (ch == '\n') {
      serialCommandBuffer[serialCommandLength] = '\0';
      if (strcmp(serialCommandBuffer, "ALARM=1") == 0) {
        automaticAlarmEnabled = true;
      } else if (strcmp(serialCommandBuffer, "ALARM=0") == 0) {
        automaticAlarmEnabled = false;
      } else if (strcmp(serialCommandBuffer, "BUZZER=1") == 0) {
        manualBuzzerTest = true;
        manualBuzzerUntilMs = millis() + 800UL;
        buzzerOutputOn = true;
        digitalWrite(PIN_BUZZER, HIGH);
      } else if (strcmp(serialCommandBuffer, "BUZZER=0") == 0) {
        manualBuzzerTest = false;
      } else if (strcmp(serialCommandBuffer, "FORCE=1") == 0) {
        forceBuzzerOn = true;
      } else if (strcmp(serialCommandBuffer, "FORCE=0") == 0) {
        forceBuzzerOn = false;
      }
      serialCommandLength = 0;
      continue;
    }
    if (serialCommandLength < sizeof(serialCommandBuffer) - 1) {
      serialCommandBuffer[serialCommandLength++] = ch;
    } else {
      serialCommandLength = 0;
    }
  }
}

void drawThickLine(int x1, int y1, int x2, int y2, uint8_t color) {
  display.drawLine(x1, y1, x2, y2, color);
  display.drawLine(x1 + 1, y1, x2 + 1, y2, color);
}

void drawSweatDrop(int x, int y, uint8_t frame) {
  const int offset = (frame == 1) ? 2 : 0;
  display.fillCircle(x, y + offset, 2, SSD1306_WHITE);
  display.drawPixel(x, y - 3 + offset, SSD1306_WHITE);
  display.drawPixel(x, y + 2 + offset, SSD1306_BLACK);
}

void drawCartoonPerson(int cx, int cy, uint8_t frame, bool coughing, bool panicking) {
  const int shift = panicking ? (frame == 1 ? 1 : (frame == 2 ? -1 : 0)) : 0;
  cx += shift;

  // Head, hair, eyes, and expression are filled for a clearer pixel-art silhouette.
  display.fillCircle(cx, cy - 15, 6, SSD1306_WHITE);
  display.fillRect(cx - 4, cy - 21, 9, 3, SSD1306_WHITE);
  display.drawPixel(cx - 2, cy - 16, SSD1306_BLACK);
  display.drawPixel(cx + 2, cy - 16, SSD1306_BLACK);
  if (coughing) display.fillCircle(cx, cy - 12, 2, SSD1306_BLACK);
  else if (panicking) display.drawFastHLine(cx - 2, cy - 11, 5, SSD1306_BLACK);
  else display.drawPixel(cx, cy - 12, SSD1306_BLACK);

  // Shirt and collar.
  display.fillRoundRect(cx - 6, cy - 8, 12, 15, 3, SSD1306_WHITE);
  display.drawLine(cx - 3, cy - 7, cx, cy - 4, SSD1306_BLACK);
  display.drawLine(cx, cy - 4, cx + 3, cy - 7, SSD1306_BLACK);
  display.drawFastVLine(cx, cy - 1, 5, SSD1306_BLACK);

  // Arms change pose so the warning, panic, and cough scenes read differently.
  if (coughing) {
    drawThickLine(cx - 4, cy - 5, cx - 10, cy - 1, SSD1306_WHITE);
    drawThickLine(cx + 4, cy - 5, cx + 2, cy - 11, SSD1306_WHITE);
    display.fillCircle(cx + 2, cy - 11, 2, SSD1306_WHITE);
  } else if (panicking) {
    drawThickLine(cx - 5, cy - 5, cx - 11, cy - 13 - (frame & 1), SSD1306_WHITE);
    drawThickLine(cx + 5, cy - 5, cx + 11, cy - 13 + (frame & 1), SSD1306_WHITE);
    display.fillCircle(cx - 11, cy - 13 - (frame & 1), 2, SSD1306_WHITE);
    display.fillCircle(cx + 11, cy - 13 + (frame & 1), 2, SSD1306_WHITE);
  } else {
    drawThickLine(cx - 5, cy - 4, cx - 10, cy + 3, SSD1306_WHITE);
    drawThickLine(cx + 5, cy - 4, cx + 12, cy - 1, SSD1306_WHITE);
  }

  drawThickLine(cx - 2, cy + 6, cx - 6, cy + 15, SSD1306_WHITE);
  drawThickLine(cx + 2, cy + 6, cx + 7, cy + 15, SSD1306_WHITE);
  display.drawFastHLine(cx - 8, cy + 16, 5, SSD1306_WHITE);
  display.drawFastHLine(cx + 5, cy + 16, 5, SSD1306_WHITE);
}

void drawHeatWaves(uint8_t frame) {
  const int shift = frame == 1 ? 2 : (frame == 2 ? -1 : 0);
  for (int x = 4; x <= 42; x += 12) {
    display.drawLine(x, 17, x + shift, 20, SSD1306_WHITE);
    display.drawLine(x + shift, 20, x, 23, SSD1306_WHITE);
    display.drawLine(x, 23, x + shift, 26, SSD1306_WHITE);
  }
}

void drawFanIcon(uint8_t frame) {
  const int cx = 40;
  const int cy = 40;
  display.drawLine(30, 48, cx, cy + 3, SSD1306_WHITE);
  display.drawLine(31, 48, cx + 1, cy + 3, SSD1306_WHITE);
  display.drawCircle(cx, cy, 2, SSD1306_WHITE);
  if (frame == 0) {
    display.fillRoundRect(cx - 2, cy - 10, 4, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx + 2, cy - 2, 8, 4, 2, SSD1306_WHITE);
    display.fillRoundRect(cx - 2, cy + 2, 4, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx - 10, cy - 2, 8, 4, 2, SSD1306_WHITE);
  } else if (frame == 1) {
    display.fillRoundRect(cx - 8, cy - 8, 5, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx + 1, cy - 8, 5, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx - 8, cy + 1, 5, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx + 1, cy + 1, 5, 8, 2, SSD1306_WHITE);
  } else {
    display.fillRoundRect(cx - 2, cy - 10, 4, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx + 2, cy - 2, 8, 4, 2, SSD1306_WHITE);
    display.fillRoundRect(cx - 2, cy + 2, 4, 8, 2, SSD1306_WHITE);
    display.fillRoundRect(cx - 10, cy - 2, 8, 4, 2, SSD1306_WHITE);
  }
  display.fillCircle(cx, cy, 2, SSD1306_BLACK);
  display.drawCircle(cx, cy, 2, SSD1306_WHITE);
}

void drawFlameScene(uint8_t frame) {
  const int flicker = (frame & 1) ? 3 : 0;
  display.fillTriangle(3, 53, 9, 38 - flicker, 15, 53, SSD1306_WHITE);
  display.fillTriangle(11, 53, 17, 41 + flicker, 23, 53, SSD1306_WHITE);
  display.fillTriangle(29, 53, 35, 39 - flicker, 41, 53, SSD1306_WHITE);
  display.fillTriangle(37, 53, 43, 43 + flicker, 48, 53, SSD1306_WHITE);
  display.fillTriangle(7, 52, 9, 45, 12, 52, SSD1306_BLACK);
  display.fillTriangle(33, 52, 35, 46, 38, 52, SSD1306_BLACK);
  drawCartoonPerson(25, 37, frame, false, true);
  display.drawFastHLine(2, 53, 47, SSD1306_WHITE);
  display.drawPixel(14 + frame * 4, 31, SSD1306_WHITE);
  display.drawPixel(37 - frame * 3, 28, SSD1306_WHITE);
  drawSweatDrop(16, 28, frame);
}

void drawHeatScene(uint8_t frame, bool danger) {
  drawHeatWaves(frame);
  drawCartoonPerson(21, 38, frame, false, danger);
  if (danger) {
    display.drawLine(8, 29, 11, 32, SSD1306_WHITE);
    display.drawLine(11, 32, 8, 35, SSD1306_WHITE);
    display.drawLine(40, 29, 43, 32, SSD1306_WHITE);
    display.drawLine(43, 32, 40, 35, SSD1306_WHITE);
    drawSweatDrop(13 + (frame & 1) * 3, 32, frame);
    drawSweatDrop(37, 35 - (frame & 1) * 3, frame);
  } else {
    drawSweatDrop(29, 25, frame);
    drawFanIcon(frame);
    display.drawLine(31, 29, 35, 30, SSD1306_WHITE);
    display.drawLine(31, 32, 35, 32, SSD1306_WHITE);
  }
}

void drawGasScene(uint8_t frame) {
  const int rise = (frame % 3) * 3;
  display.fillCircle(7, 34 - rise, 4, SSD1306_WHITE);
  display.fillCircle(12, 31 - rise, 6, SSD1306_WHITE);
  display.fillCircle(18, 34 - rise, 4, SSD1306_WHITE);
  display.drawFastHLine(5, 38 - rise, 15, SSD1306_WHITE);
  display.fillCircle(39, 25 + rise, 3, SSD1306_WHITE);
  display.fillCircle(43, 23 + rise, 5, SSD1306_WHITE);
  display.fillCircle(47, 26 + rise, 3, SSD1306_WHITE);
  display.drawFastHLine(37, 29 + rise, 12, SSD1306_WHITE);
  drawCartoonPerson(25, 38, frame, true, false);
  display.drawFastHLine(4, 20 - rise, 5, SSD1306_WHITE);
  display.drawFastHLine(42, 15 + rise, 5, SSD1306_WHITE);
  display.drawLine(39, 35, 45, 35, SSD1306_WHITE);
  display.drawLine(45, 35, 42, 38, SSD1306_WHITE);
}

void drawDisplay(const char* status) {
  if (!oledReady) return;

  const unsigned long now = millis();
  const bool danger = strcmp(status, "BAHAYA") == 0;
  const bool normal = strcmp(status, "NORMAL") == 0;
  const bool tempValid = !isnan(temperatureC) && !isnan(humidityPct);
  const bool gasBad = gasWarning();
  const bool tempBad = tempValid && temperatureC >= TEMP_WARN_C;
  const bool dhtError = !tempValid;
  uint8_t alertKinds[4];
  uint8_t alertCount = 0;
  if (flame) alertKinds[alertCount++] = 0;
  if (tempBad) alertKinds[alertCount++] = 1;
  if (gasBad) alertKinds[alertCount++] = 2;
  if (dhtError) alertKinds[alertCount++] = 3;

  if (normal || alertCount == 0) {
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(0, 0);
    display.print(F("SMART HOME"));
    display.setCursor(88, 0);
    display.print(F("NORMAL"));
    display.drawFastHLine(0, 9, 128, SSD1306_WHITE);

    // Main readings use a matched pair of compact cards with large values.
    display.drawRoundRect(2, 12, 61, 26, 4, SSD1306_WHITE);
    display.drawRoundRect(65, 12, 61, 26, 4, SSD1306_WHITE);
    display.setCursor(6, 14); display.print(F("SUHU"));
    display.setCursor(69, 14); display.print(F("LEMBAP"));
    const bool tempCompact = temperatureC >= 100.0f || temperatureC <= -10.0f;
    const uint8_t tempDigits = tempCompact ? 5 : (temperatureC >= 0.0f && temperatureC < 10.0f ? 3 : 4);
    display.setTextSize(tempCompact ? 1 : 2);
    display.setCursor(6, 22); display.print(temperatureC, 1);
    display.setTextSize(1);
    display.setCursor(8 + tempDigits * (tempCompact ? 6 : 12), 29); display.print(F("C"));
    const uint8_t humidityDigits = humidityPct >= 100.0f ? 3 : (humidityPct >= 10.0f ? 2 : 1);
    display.setTextSize(2);
    display.setCursor(69, 22); display.print(humidityPct, 0);
    display.setTextSize(1);
    display.setCursor(71 + humidityDigits * 12, 29); display.print(F("%"));

    // Gas and flame status share one clean bottom row.
    display.drawRoundRect(2, 40, 80, 23, 4, SSD1306_WHITE);
    display.drawRoundRect(84, 40, 42, 23, 4, SSD1306_WHITE);
    display.setCursor(6, 43); display.print(F("GAS ADC"));
    display.setCursor(6, 53); display.print(gasAdc);
    display.drawRoundRect(38, 53, 40, 6, 2, SSD1306_WHITE);
    // Demo scale reaches full at the warning threshold so small ADC changes are visible.
    int gasBar = (int)((long)gasAdc * 36L / GAS_WARN_ABS);
    if (gasBar > 36) gasBar = 36;
    if (gasAdc > 0 && gasBar < 1) gasBar = 1;
    if (gasBar > 0) display.fillRoundRect(40, 55, gasBar, 2, 1, SSD1306_WHITE);
    display.setCursor(89, 43); display.print(F("API"));
    display.setCursor(89, 54); display.print(F("OK"));
    display.fillTriangle(111, 57, 115, 47, 120, 57, SSD1306_WHITE);
    display.fillTriangle(113, 56, 115, 51, 118, 56, SSD1306_BLACK);
    display.display();
    return;
  }

  if (now - lastAlertPageMs >= ALERT_PAGE_PERIOD_MS) {
    lastAlertPageMs = now;
    alertPageIndex = (alertPageIndex + 1) % alertCount;
  }
  if (alertPageIndex >= alertCount) alertPageIndex = 0;
  const uint8_t scene = alertKinds[alertPageIndex];
  const uint8_t frame = (now / 280UL) % 3;

  display.clearDisplay();
  display.setTextSize(1);
  const bool blink = ((now / 350UL) & 1UL) == 0;
  if (danger && blink) {
    display.fillRect(0, 0, 128, 9, SSD1306_WHITE);
    display.setTextColor(SSD1306_BLACK);
  } else {
    display.setTextColor(SSD1306_WHITE);
  }
  display.setCursor(2, 0); display.print(status);
  display.setCursor(75, 0); display.print(alertPageIndex + 1); display.print('/'); display.print(alertCount);
  display.setCursor(103, 0); display.print(buzzerOutputOn ? F("B:ON") : F("B:--"));
  display.setTextColor(SSD1306_WHITE);
  display.drawFastHLine(0, 9, 128, SSD1306_WHITE);

  if (scene == 0) drawFlameScene(frame);
  else if (scene == 1) drawHeatScene(frame, temperatureC >= TEMP_DANGER_C);
  else if (scene == 2) drawGasScene(frame);
  else {
    display.drawRoundRect(10, 22, 30, 30, 5, SSD1306_WHITE);
    display.drawLine(18, 30, 32, 44, SSD1306_WHITE);
    display.drawLine(32, 30, 18, 44, SSD1306_WHITE);
    display.drawCircle(25, 37, 17, SSD1306_WHITE);
  }

  display.setCursor(53, 14);
  if (scene == 0) {
    display.println(F("SENSOR API"));
    display.setCursor(53, 26); display.println(F("DETEKSI!"));
    display.setCursor(53, 40); display.println(F("BAHAYA"));
    display.setCursor(53, 54); display.println(F("ALARM AKTIF"));
  } else if (scene == 1) {
    display.println(temperatureC >= TEMP_DANGER_C ? F("SUHU BAHAYA") : F("SUHU TINGGI"));
    display.setTextSize(2);
    display.setCursor(53, 23); display.print(temperatureC, 1);
    display.setTextSize(1);
    display.setCursor(103, 31); display.print(F("C"));
    display.setCursor(53, 43); display.println(temperatureC >= TEMP_DANGER_C ? F("PANAS BRUTAL") : F("KIPAS-KIPAS"));
    display.setCursor(53, 54); display.println(temperatureC >= TEMP_DANGER_C ? F("AMBANG 35 C") : F("AMBANG 33 C"));
  } else if (scene == 2) {
    display.println(F("GAS MQ-2"));
    display.setTextSize(2);
    display.setCursor(53, 23); display.print(gasAdc);
    display.setTextSize(1);
    display.setCursor(53, 39); display.println(gasDanger() ? F("BAHAYA") : F("WASPADA"));
    display.setCursor(53, 54); display.println(F("ASAP + BATUK"));
  } else {
    display.println(F("DHT22"));
    display.setCursor(53, 27); display.println(F("DATA ERROR"));
    display.setCursor(53, 40); display.println(F("CEK SENSOR"));
    display.setCursor(53, 54); display.println(F("CEK KABEL"));
  }
  display.display();
}
void drawStartupEyes(bool open) {
  if (!oledReady) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  if (open) {
    display.drawRoundRect(22, 16, 36, 28, 12, SSD1306_WHITE);
    display.drawRoundRect(70, 16, 36, 28, 12, SSD1306_WHITE);
    display.fillCircle(40, 30, 6, SSD1306_WHITE);
    display.fillCircle(88, 30, 6, SSD1306_WHITE);
    display.fillCircle(42, 28, 2, SSD1306_BLACK);
    display.fillCircle(90, 28, 2, SSD1306_BLACK);
  } else {
    display.drawFastHLine(27, 30, 26, SSD1306_WHITE);
    display.drawFastHLine(75, 30, 26, SSD1306_WHITE);
    display.drawLine(30, 27, 34, 30, SSD1306_WHITE);
    display.drawLine(98, 30, 102, 27, SSD1306_WHITE);
  }
  display.setTextSize(1);
  display.setCursor(38, 52);
  display.print(F("SMART HOME"));
  display.display();
}
void startupAnimation() {
  const bool canDraw = oledReady;
  if (canDraw) {
    drawStartupEyes(true); delay(420);
    drawStartupEyes(false); delay(240);
    drawStartupEyes(true); delay(520);
    drawStartupEyes(false); delay(240);
    drawStartupEyes(true); delay(320);
  }

  if (canDraw) {
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(31, 7);
    display.println(F("SMART HOME"));
    display.setCursor(25, 18);
    display.println(F("SAFETY SYSTEM"));
    display.drawFastHLine(14, 28, 100, SSD1306_WHITE);
    display.setCursor(31, 36);
    display.println(F("MENYIAPKAN"));
    display.setCursor(46, 45);
    display.println(F("SENSOR"));
    display.drawRoundRect(12, 55, 104, 7, 3, SSD1306_WHITE);
    display.display();
  }

  // Wall's-inspired playful pulse: short-short-long, repeated, then two long calls.
  // This active buzzer has fixed pitch, so the tune is represented by rhythm.
  const uint16_t jingleDurations[] = {95, 65, 95, 65, 240, 140, 95, 65, 95, 65, 360, 170, 150, 70, 430, 180};
  const bool jingleOn[] = {true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false};
  for (uint8_t i = 0; i < 16; ++i) {
    buzzerOutputOn = jingleOn[i];
    digitalWrite(PIN_BUZZER, buzzerOutputOn ? HIGH : LOW);
    delay(jingleDurations[i]);
  }
  buzzerOutputOn = false;
  digitalWrite(PIN_BUZZER, LOW);

  for (int progress = 0; progress <= 100; progress += 10) {
    if (canDraw) {
      display.fillRect(14, 57, 100, 3, SSD1306_BLACK);
      const int width = progress;
      if (width > 0) display.fillRoundRect(14, 57, width, 3, 1, SSD1306_WHITE);
      display.display();
    }
    delay(90);
  }
}
void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_MQ2, ADC_11db);
  pinMode(PIN_FLAME_SIM, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_BUZZER, LOW);

  dht.setup(PIN_DHT, DHTesp::DHT22);
  Wire.begin(PIN_OLED_SDA, PIN_OLED_SCL);
  oledReady = display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  if (oledReady) {
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(0, 0);
    display.println(F("SMART HOME SAFETY"));
    display.println(F("Memulai sensor..."));
    display.display();
  }
  startupAnimation();
  Serial.println(F("BOOT: SMART HOME SAFETY SIAP"));
}

void loop() {
  const unsigned long now = millis();
  handleSerialCommands();

  if (now - lastGasSampleMs >= GAS_SAMPLE_PERIOD_MS) {
    lastGasSampleMs = now;
    updateGasSample();
  }

  // DHT22 cannot produce a genuinely new reading faster than roughly 2 seconds.
  if (now - lastDhtSampleMs >= DHT_SAMPLE_PERIOD_MS) {
    lastDhtSampleMs = now;
    TempAndHumidity reading = dht.getTempAndHumidity();
    if (!isnan(reading.temperature) && !isnan(reading.humidity)) {
      temperatureC = reading.temperature;
      humidityPct = reading.humidity;
    }
  }

  flame = digitalRead(PIN_FLAME_SIM) == LOW;
  if (isnan(gasBaseline) && gasSampleCount >= 5) gasBaseline = gasAdc;

  const bool tempValid = !isnan(temperatureC);
  const bool danger = flame || gasDanger() || (tempValid && temperatureC >= TEMP_DANGER_C);
  const bool warning = gasWarning() || (tempValid && temperatureC >= TEMP_WARN_C);
  const char* status = danger ? "BAHAYA" : (warning || flame ? "WASPADA" : (tempValid ? "NORMAL" : "DHT ERROR"));

  // Slowly follow clean-air changes; freeze baseline while gas is rising/alarming.
  if (!gasWarning() && !gasDanger() && !isnan(gasBaseline)) {
    gasBaseline += 0.003f * (gasAdc - gasBaseline);
  }
  updateBuzzer(danger, warning || flame);

  if (now - lastDisplayMs >= DISPLAY_PERIOD_MS) {
    lastDisplayMs = now;
    drawDisplay(status);
  }
  if (now - lastSerialMs >= SERIAL_PERIOD_MS) {
    lastSerialMs = now;
    Serial.print(F("Gas ADC: ")); Serial.print(gasAdc);
    Serial.print(F(" | baseline: ")); Serial.print(gasBaseline, 0);
    Serial.print(F(" | Suhu: ")); Serial.print(temperatureC, 1); Serial.print(F(" C"));
    Serial.print(F(" | RH: ")); Serial.print(humidityPct, 0); Serial.print(F("%"));
    Serial.print(F(" | Flame: ")); Serial.print(flame ? F("TERDETEKSI") : F("normal"));
    Serial.print(F(" | STATUS: ")); Serial.println(status);
  }
  delay(2);
}
