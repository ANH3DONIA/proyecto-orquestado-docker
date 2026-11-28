# Proyecto Orquestado con Docker

Aplicación Full Stack contenedorizada con **Docker Compose**, compuesta por:

- **Frontend:** React + Vite (`http://localhost:5173`)
- **Backend:** Django REST Framework + Swagger UI (`http://localhost:8000`)
- **Base de Datos:** MySQL 8 con volumen persistente (`mysql_data`)

## Requisitos previos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y en ejecución.

## Instrucciones de instalación y ejecución

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/ANH3DONIA/proyecto-orquestado-docker.git
   cd proyecto-orquestado-docker
   ```

2. Crear el archivo `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Construir y levantar todos los contenedores:
   ```bash
   docker compose up -d --build
   ```

4. Verificar que los 3 contenedores están activos:
   ```bash
   docker ps
   ```

5. Acceder a los servicios:
   - **Frontend (React):** http://localhost:5173
   - **Backend (Swagger API):** http://localhost:8000

6. Apagar los contenedores conservando los datos en MySQL:
   ```bash
   docker compose down
   ```
