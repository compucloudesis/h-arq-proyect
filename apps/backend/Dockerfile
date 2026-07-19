FROM node:18-alpine

WORKDIR /app

# Copiar archivos de dependencias
COPY package.json ./

# Instalar dependencias de producción
RUN npm install --omit=dev

# Copiar el código del servidor y código fuente
COPY server.js ./
COPY src/ ./src/

# Configurar variables de entorno por defecto
ENV PORT=4000
ENV NODE_ENV=production

EXPOSE 4000

CMD ["node", "server.js"]
