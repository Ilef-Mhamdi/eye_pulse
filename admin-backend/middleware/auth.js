/**
 * authMiddleware.js – Middleware d'authentification JWT
 */
const jwt = require('jsonwebtoken');

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentification requise' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (!decoded.userId) {
      return res.status(401).json({ message: 'Token invalide' });
    }

    req.user = { 
      userId: decoded.userId, 
      role: decoded.role || 'user',
      email: decoded.email 
    };
    
    next();
  } catch (error) {
    console.error('Erreur d\'authentification:', error);
    res.status(401).json({ 
      message: error.name === 'TokenExpiredError' 
        ? 'Session expirée' 
        : 'Authentification échouée' 
    });
  }
};