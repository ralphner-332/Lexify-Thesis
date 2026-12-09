import jwt from 'jsonwebtoken';
import { env } from '../src/config/env';

const annieToken = jwt.sign(
  {
    id: '730911fc-874f-432d-8822-29792e828b11',
    email: 'annie.castro@urios.edu.ph',
    role: 'STUDENT',
    isDemo: false,
  },
  env.JWT_SECRET,
  { expiresIn: '7d' }
);

const adminToken = jwt.sign(
  {
    id: '3ec12726-6d9d-4ab1-b6c3-b43a11ffa997',
    email: 'admin@lexify.local',
    role: 'ADMIN',
    isDemo: true,
  },
  env.JWT_SECRET,
  { expiresIn: '7d' }
);

console.log('ANNIE_TOKEN:', annieToken);
console.log('ADMIN_TOKEN:', adminToken);
