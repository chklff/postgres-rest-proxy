# PostgreSQL REST Proxy

## Overview
PostgreSQL REST Proxy is a Node.js application providing an authenticated administrative REST API for interacting with a PostgreSQL database. It enables administrators to execute SQL queries directly via HTTP requests.

## Features
- Execute SQL queries through administrator-authenticated REST API endpoints
- Retrieve detailed information about query execution, including records and rows affected
- Support for a variety of SQL operations: SELECT, INSERT, UPDATE, DELETE
- Test database connectivity and list available tables
- Listen only on the loopback interface unless another host is explicitly configured

## Prerequisites
- Node.js (Version 16 or later)
- PostgreSQL database server
- Access to modify environment variables for secure credential storage

## Installation

### Clone the Repository
```bash
git clone [your-repo-url]
cd [your-repo-directory]
```

### Setting Up Environment Variables
Create a `.env` file in the root directory with the following content:

```
DB_USER=yourDatabaseUsername
DB_PASSWORD=yourDatabasePassword
DB_HOST=yourDatabaseHost
DB_DATABASE=yourDatabaseName
DB_PORT=yourDatabasePort
PORT=applicationPort
PROXY_HOST=127.0.0.1
ADMIN_API_TOKEN=
```

Generate a unique administrator token with `openssl rand -hex 32` and assign its output to `ADMIN_API_TOKEN`. The application refuses to start when the token is missing, contains whitespace, or is shorter than 32 bytes. Keep the token secret; possession of it grants access to the arbitrary-SQL API.

### Install Dependencies
```bash
npm install
```

## Usage

### Running the Application

#### With Node.js
Start the server using Node.js:
```bash
npm start
```
This will launch the PostgreSQL REST Proxy at `http://127.0.0.1:5479` by default. To accept connections through a trusted network or TLS reverse proxy, set `PROXY_HOST` to the interface that proxy uses.

#### Alternative Start Command
You can also start the server directly with:
```bash
node server.js
```

### API Endpoints

#### Test Database Connection
- **Endpoint:** `/test-db`
- **Method:** `GET`
- **Authentication:** `Authorization: Bearer <administrator token>`
- **Description:** Tests the connection to the database and returns a list of available tables in the public schema.

```bash
curl --location --request GET 'http://yourserver:5479/test-db' \
  --header "Authorization: Bearer ${ADMIN_API_TOKEN}"
```

#### Execute Query
- **Endpoint:** `/query`
- **Method:** `POST`
- **Authentication:** `Authorization: Bearer <administrator token>`
- **Body:** `{ "sql": "your SQL query here" }`
- **Content-Type:** `application/json`
- **Description:** Executes the provided SQL query and returns the result.

```bash
curl --location --request POST 'http://yourserver:5479/query' \
  --header "Authorization: Bearer ${ADMIN_API_TOKEN}" \
  --header 'Content-Type: application/json' --data-raw '{
  "sql": "SELECT * FROM your_table;"
}'
```

### Response Format
Successful query responses include:
- `records`: Array of row objects returned by the query
- `rowsAffected`: Number of rows affected by the query
- `fields`: Array of field metadata objects

## Security and Best Practices
- Never expose sensitive database credentials
- Use environment variables for configuration
- Protect the administrator token like a database credential and rotate it if it is disclosed
- Keep the default loopback binding, or expose the service only through a trusted TLS reverse proxy
- Employ parameterized queries to prevent SQL injection when possible
- Treat every token holder as a database administrator because this API intentionally executes arbitrary SQL queries
- Use HTTPS in production environments
- Configure a dedicated database user with only the permissions administrators need through this proxy

## Dependencies
- `express`: Web framework for Node.js
- `pg`: PostgreSQL client for Node.js
- `dotenv`: Environment variable management

## Contributing
Contributions to this project are welcome. Please fork the repository and submit a pull request.

## License
MIT License
