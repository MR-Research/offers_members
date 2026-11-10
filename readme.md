# Plataforma web de ofertas

Servidor para un sitio web basado en SSR (Server-Side Rendering), utilizando NodeJS y ExpressJS como servidor web, Prisma como ORM (Objetc-Relationship Management), Astro y ReactJS como frameworks para renderizar los sitios web, y React Bootstrap como framework para las interfaces gráficas.


# Descripción del repositorio

El repositorio contiene la configuración de NodeJS con las dependencias necesarias, el script principal para ejecutar el servidor web, el esquema de base de datos datos definido usando Prisma ORM, las configuraciones necesarias para integrar Astro y ReactJS, así como la configuración necesaria para configurar React como middleware en ExpressJS. Este conjunto de configuraciones permite establecer a ExpressJS como el primer punto de entrada cuando ocurren solicitudes web, implementar middleware (como Astro) para servir contenido pre-renderizado, así como contenido dinámico, usando plantillas para elementos web responsivos usando Bootstrap a través de React Bootstrap y Astro.

## Archivos principales del repositorio

A continuación se detallan los archivos principales del repositorio y su funcionamiento:
- **package.json**: archivo que define las dependencias necesarias para ejecutar el script server.js en el entorno de node.
	
- **schema.prisma**: Archivo principal que define las configuraciones de la base de datos a la que prisma podrá conectarse, incluyendo el DBMS (DataBase Management System) y los datos de conexión. Adicionalmente, Prisma define el esquema de las tablas de la base de datos usando una [sintaxis descriptiva](https://www.prisma.io/docs/getting-started/setup-prisma/add-to-existing-project/relational-databases-typescript-sqlserver), con la cual se generan los accesos a los modelos de las bases de datos y se representan como objetos tipados, permitiendo hacer queries que cuentan con [distintos beneficios](https://www.prisma.io/docs/orm/prisma-client).
- **tsconfig.json**: Archivo necesario para incorporar Astro con React, y así poder usar plantillas programadas con la [sintaxis de react](https://react.dev/reference/react) como componentes de Astro.
- **astro.config.mjs**: Archivo que establece a React como middleware dentro del entorno de Node, permitiendo así utilizar los beneficios de SSR dentro de node, y por extensión, dentro de ExpressJS.
- **server.js**: Código principal de la plataforma web. En este archivo se integran los frameworks antes mencionados para servir contenido web. Dicho contenido debe ser previamente compilado. Los modelos de bases de datos de Astro también deben ser previamente generados para poder ser utilizados dentro del código principal del servidor.
	> El código principal del servidor cuenta con las siguientes funciones:
	-	Imports generales: se importan las librerías de express, prisma, dotenv, y las funciones que genera Astro para administrar el contenido web generado (a partir de las plantillas web).
	-	Función getData(cardID): la única función encargada de obtener la información de las ofertas del usuario que las solicita. Para averiguar el usuario que está solicitando sus ofertas, primero se parsea la URL que recibe el servidor, y se determina si proviene del prefijo `memberID/[Número de tarjeta]`. Posteriormente, se realizan las solicitudes de datos usando los métodos generados por Prisma.
	-	Función app.use: son las funciones usadas como middlewares para obtener la información de la URL solicitada del cliente, así como servir el contenido generado por Astro (la página web responsiva que puede contener una combinación de contenido estático y dinámico).


## Uso del archivo .env

El proyecto hace uso de la librería `dotenv`, por lo cual, es necesario contar con la siguiente plantilla en el archivo .env:
 - PORT_DEV: El puerto en el que el servidor responderá cuando se ejecute en entorno de desarrollo.
 - PORT_PROD: El puerto en el que el servidor responderá cuando se ejecute en entorno de producción.
 - SQL_HOST: La IP de la base de datos.
 - SQL_PORT: El puerto de la base de datos
 - SQL_DATABASE: El nombre de la base de datos.
 - SQL_USER: El usuario de la base de datos.
 - SQL_PASSWORD: La contraseña de la base de datos.
 - DATABASE_URL: `sqlserver://${}:${};database=${};user=${};password=${};encrypt=true;TrustServerCertificate=true`

## Dependencias del proyecto
- `"astro-bootstrap": "^0.7.2"`
- `"bootstrap": "^5.3.6"`
- `"cors": "^2.8.5"`
- `"cross-env": "^7.0.3"`
- `"datatables.net-bs5": "^2.3.1"` (ya no se usa)
- `"datatables.net-dt": "^2.3.1"` (ya no se usa)
- `"datatables.net-fixedheader-bs5": "^4.0.2"` (ya no se usa)
- `"datatables.net-plugins": "^2.3.0"` (ya no se usa)
- `"datatables.net-react": "^1.0.1"` (ya no se usa)
- `"datatables.net-responsive-bs5": "^3.0.4"` (ya no se usa)
- `"datatables.net-scroller-bs5": "^2.4.3"` (ya no se usa)
- `"datatables.net-searchpanes-bs5": "^2.3.3"` (ya no se usa)
- `"decimal.js": "^10.5.0"`
- `"dotenv": "^16.5.0"`
- `"express": "^5.1.0"`
- `"nanostores": "^1.0.1"`
- `"react": "^19.1.0"`
- `"react-bootstrap": "^2.10.10"`
- `"react-dom": "^19.1.0"`
- `"@faker-js/faker": "^9.8.0"` (dependencia de desarrollo)
- `"prisma": "^6.8.2"` (dependencia de desarrollo)
- `"sass": "^1.89.0"` (dependencia de desarrollo)

## Instalación de dependencias globales

- Instalar node >= 22
	> `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash`
	> `\. "$HOME/.nvm/nvm.sh"`
- Instalar pm2
	> `npm install pm2@latest -g`

## Ejecución del servidor

Durante la primera ejecución, asegurarse de que las dependencias estén instaladas usando `npm install`, y los siguientes comandos hayan sido ejecutados al menos una vez.
Cuando se realicen modificaciones a las plantillas de Astro o de React (o se ejecute por primera vez), ejecutar el comando `npm run build`, o alternativamente `astro --config astro.config.mjs build`.
Si se realizaron modificaciones al esquema de datos de Prisma, ejecutar el siguiente comando. Advertencia, si se ejecuta prisma en modo "introspect" usando `npx prisma db pull`, la librería creará los modelos para todas las tablas presentes en la base de datos configurada, para generar los archivos necesarios con la configuración actual, ejecutar `npx prisma generate`.

## Comandos abreviados en package.json
- **test**: `cross-env NODE_ENV=development nodemon server.js` usando cross-env para pasarle la variable `NODE_ENV` con el valor `development` y el servidor utilice los puertos y configuraciones adecuadas para el modo de desarrollo.
- **start**: `cross-env NODE_ENV=production node server.js` usando cross-env para pasarle la variable `NODE_ENV` con el valor `production` y el servidor utilice los puertos y configuraciones adecuadas para el modo de producción.
- **build**: `astro --config astro.config.mjs build` necesario para generar el contenido estático y dinámico de las páginas creadas usando Astro y React. Cada modificación de las plantillas de Astro y React, requiere ejecutar este comando.

## Vistas desarrolladas (endpoints)

**/memberID/[número de tarjeta]**: Sitio que muestra un listado en forma de cuadrícula de las ofertas disponibles si existe el número de tarjeta. Cuenta con selección de sucursal, búsqueda, y paginación. La vista es responsiva y se adapta a dispositivos móviles. Gracias al uso de la tecnología SSR, el usuario final recibe un sitio pre-renderizado con los datos necesarios ya cargados. Adicionalmente, el usuario recibe código minificado y revuelto, lo que implica que sólo recibe el código que es necesario para ejecutar las funciones de la página. Debido a la naturaleza del diseño, no se expone ninguna URL a la que se pueda acceder a alguna API JSON interna para obtener la información de los datos de los usuarios.


## Uso a través de un proxy inverso con nginx

El servidor está configurado para escuchar solicitudes provenientes exclusivamente de localhost `127.0.0.1`, por lo que es necesario usar un servidor proxy para que pueda recibir conexiones externas.
