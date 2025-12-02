import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { users } from "./database.js";
import dotenv from "dotenv";
dotenv.config();

export function registerUser(email, password) {
    const hashed = bcrypt.hashSync(password, 10);
    users.push({ email, password: hashed });
    return true;
}

export function loginUser(email, password) {
    const user = users.find(u => u.email === email);
    if (!user) return null;

    const matches = bcrypt.compareSync(password, user.password);
    if (!matches) return null;

    const token = jwt.sign(
        { email },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    return token;
}

export function verifyToken(req, res, next) {
    const header = req.headers.authorization;
    if (!header) return res.status(401).send("No token provided");

    const token = header.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (e) {
        return res.status(403).send("Invalid token");
    }
}
