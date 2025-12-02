import express from "express";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { users } from "./database.js";
import { verifyToken } from "./auth.js";

dotenv.config();

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

// =========================
// 🔐 AES-256 CONFIG
// =========================
const SECRET_KEY = crypto.randomBytes(32);
const IV = crypto.randomBytes(16);

// =========================
// 🎨 PLANTILLAS HTML
// =========================

const getTemplate = (type, data) => {
  const templates = {
    success: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Éxito</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="min-h-screen bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 flex items-center justify-center p-4">
        <div class="w-full max-w-md">
          <div class="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20 text-center">
            <!-- Icono de éxito -->
            <div class="flex justify-center mb-6">
              <div class="bg-gradient-to-br from-green-500 to-emerald-600 p-4 rounded-full shadow-lg animate-bounce">
                <svg class="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
            </div>
            
            <h1 class="text-3xl font-bold text-gray-800 mb-4">${data.title}</h1>
            <p class="text-gray-600 mb-6">${data.message}</p>
            
            ${data.extra || ""}
            
            <a 
              href="${data.link}"
              class="inline-block w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold py-4 rounded-xl hover:from-green-700 hover:to-emerald-700 transform hover:scale-105 transition duration-200 shadow-lg"
            >
              ${data.buttonText}
            </a>
          </div>
        </div>
      </body>
      </html>
    `,

    error: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="min-h-screen bg-gradient-to-br from-red-400 via-pink-500 to-rose-600 flex items-center justify-center p-4">
        <div class="w-full max-w-md">
          <div class="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20 text-center">
            <!-- Icono de error -->
            <div class="flex justify-center mb-6">
              <div class="bg-gradient-to-br from-red-500 to-pink-600 p-4 rounded-full shadow-lg animate-pulse">
                <svg class="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
            </div>
            
            <h1 class="text-3xl font-bold text-gray-800 mb-4">${data.title}</h1>
            <p class="text-gray-600 mb-8">${data.message}</p>
            
            <a 
              href="${data.link}"
              class="inline-block w-full bg-gradient-to-r from-red-600 to-pink-600 text-white font-semibold py-4 rounded-xl hover:from-red-700 hover:to-pink-700 transform hover:scale-105 transition duration-200 shadow-lg"
            >
              ${data.buttonText}
            </a>
          </div>
        </div>
      </body>
      </html>
    `,

    loginSuccess: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Login Exitoso</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <div class="w-full max-w-2xl">
          <div class="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20">
            <!-- Icono de éxito -->
            <div class="flex justify-center mb-6">
              <div class="bg-gradient-to-br from-blue-500 to-purple-600 p-4 rounded-full shadow-lg">
                <svg class="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                </svg>
              </div>
            </div>
            
            <h1 class="text-3xl font-bold text-gray-800 text-center mb-2">¡Login exitoso!</h1>
            <p class="text-gray-600 text-center mb-8">Has iniciado sesión correctamente</p>
            
            <!-- Token JWT -->
            <div class="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 mb-8">
              <div class="flex items-center justify-between mb-3">
                <label class="text-sm font-bold text-gray-700 flex items-center">
                  <svg class="w-5 h-5 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
                  </svg>
                  Tu token JWT
                </label>
                <button 
                  onclick="copyToken()"
                  class="text-xs bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg transition duration-200 flex items-center space-x-1"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                  </svg>
                  <span>Copiar</span>
                </button>
              </div>
              <textarea 
                id="tokenArea"
                readonly
                class="w-full h-32 px-4 py-3 rounded-xl border border-gray-300 font-mono text-xs bg-white resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              >${data.token}</textarea>
            </div>

            <!-- Botones de acción -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onclick="localStorage.setItem('token', '${data.token}'); window.location.href='/dashboard.html'"
                class="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-xl hover:from-purple-700 hover:to-pink-700 transform hover:scale-105 transition duration-200 shadow-lg"
              >
                Ir al Dashboard
              </button>
              <a 
                href="/login.html"
                class="bg-gray-600 text-white font-semibold py-4 rounded-xl hover:bg-gray-700 transition duration-200 shadow-lg text-center flex items-center justify-center"
              >
                Volver al Login
              </a>
            </div>
          </div>
        </div>
        
        <script>
          function copyToken() {
            const tokenArea = document.getElementById('tokenArea');
            tokenArea.select();
            document.execCommand('copy');
            
            const notification = document.createElement('div');
            notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-xl z-50';
            notification.textContent = '✓ Token copiado al portapapeles';
            document.body.appendChild(notification);
            
            setTimeout(() => {
              notification.style.opacity = '0';
              notification.style.transition = 'opacity 0.3s';
              setTimeout(() => notification.remove(), 300);
            }, 2000);
          }
          
          // Guardar token automáticamente
          localStorage.setItem('token', '${data.token}');
        </script>
      </body>
      </html>
    `,
  };

  return templates[type];
};

// =======================
// RUTA PRINCIPAL
// =======================
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

// =======================
// REGISTRO
// =======================
app.post("/register", (req, res) => {
  const { email, password } = req.body;

  // Validar que el usuario no exista
  const existingUser = users.find((u) => u.email === email);
  if (existingUser) {
    return res.send(
      getTemplate("error", {
        title: "Usuario ya existe",
        message: "Ya existe una cuenta con este correo electrónico",
        link: "/register.html",
        buttonText: "Volver al registro",
      })
    );
  }

  const hashed = bcrypt.hashSync(password, 10);
  users.push({ email, password: hashed });

  res.send(
    getTemplate("success", {
      title: "¡Registro exitoso!",
      message: `Tu cuenta ha sido creada correctamente`,
      extra: `<p class="text-sm text-gray-500 mb-4">Email: <span class="font-semibold">${email}</span></p>`,
      link: "/login.html",
      buttonText: "Iniciar sesión",
    })
  );
});

// =======================
// LOGIN (JWT)
// =======================
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.send(
      getTemplate("error", {
        title: "Usuario no encontrado",
        message: "No existe una cuenta con este correo electrónico",
        link: "/login.html",
        buttonText: "Volver al login",
      })
    );
  }

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    return res.send(
      getTemplate("error", {
        title: "Contraseña incorrecta",
        message: "La contraseña ingresada no es correcta",
        link: "/login.html",
        buttonText: "Intentar de nuevo",
      })
    );
  }

  const token = jwt.sign({ email }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });

  res.send(getTemplate("loginSuccess", { token }));
});

// =======================
// CIFRAR AES-256
// =======================
app.post("/encrypt", (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: "Falta el texto" });
  }

  const cipher = crypto.createCipheriv("aes-256-cbc", SECRET_KEY, IV);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  res.json({
    iv: IV.toString("hex"),
    encrypted,
  });
});

app.post("/decrypt", (req, res) => {
  const { encrypted, iv } = req.body;

  if (!encrypted || !iv) {
    return res.status(400).json({ error: "Faltan datos para descifrar" });
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-cbc",
      SECRET_KEY,
      Buffer.from(iv, "hex")
    );

    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    res.json({ decrypted });
  } catch (error) {
    res.status(400).json({
      error: "Error al descifrar",
      message: "Verifica que el IV y el texto cifrado sean correctos",
    });
  }
});

// =======================
// INICIAR SERVIDOR
// =======================
app.listen(process.env.PORT, () => {
  console.log("Servidor en http://localhost:" + process.env.PORT);
});
