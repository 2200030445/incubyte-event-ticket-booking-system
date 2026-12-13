import bcrypt from 'bcryptjs';
import { getDatabase } from '../db/database';
import { User, UserRole } from '../types';
import { generateToken } from '../middleware/auth';

export interface RegisterDTO {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: number;
    email: string;
    name: string;
    role: UserRole;
    created_at: string;
  };
  token: string;
}

export class AuthService {
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async register(data: RegisterDTO): Promise<AuthResponse> {
    const { email, password, name, role = 'user' } = data;

    if (!email || !password || !name) {
      throw { status: 400, message: 'Email, password, and name are required.' };
    }

    if (!this.validateEmail(email)) {
      throw { status: 400, message: 'Invalid email format.' };
    }

    if (password.length < 6) {
      throw { status: 400, message: 'Password must be at least 6 characters long.' };
    }

    if (role !== 'user' && role !== 'admin') {
      throw { status: 400, message: "Role must be either 'user' or 'admin'." };
    }

    const db = await getDatabase();
    const existing = await db.get<User>('SELECT id FROM users WHERE email = ?', email.toLowerCase().trim());

    if (existing) {
      throw { status: 400, message: 'Email already in use.' };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();

    const result = await db.run(
      `INSERT INTO users (email, password, name, role, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      email.toLowerCase().trim(),
      hashedPassword,
      name.trim(),
      role,
      createdAt
    );

    const userId = result.lastID!;

    const userPayload = {
      id: userId,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      role: role as UserRole,
      created_at: createdAt,
    };

    const token = generateToken({
      userId: userPayload.id,
      email: userPayload.email,
      name: userPayload.name,
      role: userPayload.role,
    });

    return {
      user: userPayload,
      token,
    };
  }

  async login(data: LoginDTO): Promise<AuthResponse> {
    const { email, password } = data;

    if (!email || !password) {
      throw { status: 400, message: 'Email and password are required.' };
    }

    const db = await getDatabase();
    const user = await db.get<User>(
      'SELECT id, email, password, name, role, created_at FROM users WHERE email = ?',
      email.toLowerCase().trim()
    );

    if (!user || !user.password) {
      throw { status: 401, message: 'Invalid credentials.' };
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw { status: 401, message: 'Invalid credentials.' };
    }

    const userPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      created_at: user.created_at,
    };

    const token = generateToken({
      userId: userPayload.id,
      email: userPayload.email,
      name: userPayload.name,
      role: userPayload.role,
    });

    return {
      user: userPayload,
      token,
    };
  }
}

export const authService = new AuthService();
