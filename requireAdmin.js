// req.userId and req.userRole --> set by the /api middlewares in server.js
module.exports = function requireAdmin(req, res, next) {
    if (!req.userId) {
        return res.status(401).json({ error: 'Not logged in' });
    }
    if (req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Admins only' });
    }
    next();
};