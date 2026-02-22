import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export const authentication = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    console.log('Verifying token:', token);
    console.log('JWT Secret:', process.env.JWT_SECRET ? 'Set' : 'Using fallback');
    console.log('Token length:', token.length);
    
    // Add token validation
    if (token.length < 50) {
      return res.status(403).json({ error: 'Invalid token format' });
    }
    
    const user = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    
    if (!user) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    console.error('Full error:', error);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '1h' });
};

export const hashPassword = async (password) => {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
};

export const verifyPassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};
