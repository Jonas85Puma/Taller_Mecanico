# Dockerfile para React + Shadcn/ui
FROM node:20

WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Limpiar cache y instalar dependencias
RUN npm cache clean --force && npm ci

# Copiar código fuente
COPY . .

# Exponer puerto
EXPOSE 5173

# Comando para desarrollo
CMD ["npm", "run", "dev", "--", "--host"]