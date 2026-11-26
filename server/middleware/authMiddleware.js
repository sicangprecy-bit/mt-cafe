// authMiddleware.js  (CommonJS; adapt to `import` if server.js uses ES modules)
// npm i jsonwebtoken
//
// Assumes your login route signs a JWT like:
//   jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "8h" })
// If your server uses another token scheme, keep the same two functions and
// change only how `req.user` is filled in.

const jwt = require("jsonwebtoken");

function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Please log in to continue." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    const role = String(req.user?.role || "").toLowerCase();

    if (!roles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to do this.",
      });
    }

    next();
  };
}

module.exports = { verifyToken, requireRole };

/* ------------------------------------------------------------------
   USE IT IN server.js
   ------------------------------------------------------------------

   const { verifyToken, requireRole } = require("./authMiddleware");

   // Everything under /api/staff needs a logged-in admin or cashier...
   app.use("/api/staff", verifyToken, requireRole("admin", "cashier"));

   // ...and admin-only areas need an admin. Put these BEFORE the routes
   // they protect, e.g. for the pages that only admins can open:
   app.use("/api/staff/categories", verifyToken, requireRole("admin"));
   app.use("/api/staff/products", verifyToken, requireRole("admin"));
   app.use("/api/staff/contact-messages", verifyToken, requireRole("admin"));
   // (also customers, payments, reports, settings, if they live under /api/staff)

   // Customer-only API
   app.use("/api/customer", verifyToken, requireRole("customer"));

   // Single routes, e.g. removing a photo from the Memory Wall:
   app.delete("/api/photos/:id", verifyToken, requireRole("admin", "customer"), handler);
   // ...and inside the handler, let a customer delete only their OWN photo
   // (compare photo.userId with req.user.id); admins may delete any.

   Routes that stay public: login, register, forgot-password, GET /api/products,
   GET /api/categories, GET /api/photos, POST /api/contact.
------------------------------------------------------------------ */
