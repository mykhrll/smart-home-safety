const path = require("path");

module.exports = {
  uiHost: "0.0.0.0",
  httpAdminRoot: "/red",
  httpAdminMiddleware: function(req, res, next) {
    const remote = req.socket.remoteAddress || "";
    if (remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1") return next();
    return res.sendStatus(403);
  },
  httpNodeRoot: "/",
  httpStatic: [{
    path: path.resolve(__dirname, "../web"),
    root: "/dashboard/"
  }],
  userDir: path.resolve(__dirname),
  flowFile: "flows.json",
  contextStorage: {
    default: { module: "memory" },
    file: { module: "localfilesystem" }
  },
  functionGlobalContext: {}
};
