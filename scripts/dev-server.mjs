import { createServer } from "node:http";
import next from "next";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const hostname = process.env.HOSTNAME ?? "0.0.0.0";

const app = next({
  dev: true,
  dir: process.cwd(),
  hostname,
  port,
  conf: {
    distDir: ".next-dev",
  },
  webpack: true,
});

const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => handle(req, res)).listen(port, hostname, () => {
      console.log(
        `> ALMELLER Workforce OS listo en http://${hostname}:${port} (custom dev server)`
      );
    });
  })
  .catch((error) => {
    console.error("No se pudo iniciar el servidor de desarrollo.", error);
    process.exit(1);
  });
