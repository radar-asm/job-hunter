import { sendEmail } from './service.js';

async function main(): Promise<void> {
  const result = await sendEmail({
    to: 'yamil.t.351@proton.me',
    subject: 'Resumen: postulaciones Easy Apply en LinkedIn',
    body: [
      'Hola,',
      '',
      'Resumen de las postulaciones Easy Apply (Solicitud sencilla) que encontré en LinkedIn:',
      '',
      '1. Nodejs/React Developer SSr Confidencial (Confidencial) - ENVIADA (solicitud enviada).',
      '2. Full Stack Developer Black Dragon Capital - pendiente (la página de detalle no mostró el botón Solicitud sencilla).',
      '3. Fullstack Engineer (Empleo verificado) Huzzle.com - en progreso (formulario con pasos adicionales de experiencia laboral).',
      '4. Software Engineer Foundation AI Buenos Aires - por aplicar.',
      '5. Back-End Developer Jobgether - por aplicar.',
      '',
      'Quedo atento a si querés continuar con los trabajos 2, 4 y 5, o con el detalle del trabajo 3.',
    ].join('\n'),
  });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
