import { sendEmail } from './service.js';

async function main(): Promise<void> {
  const result = await sendEmail({
    to: 'yamil.t.351@proton.me',
    subject: 'Prueba de email',
    body: 'Hola, este es un correo de prueba desde el servicio de email del repositorio.',
  });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
