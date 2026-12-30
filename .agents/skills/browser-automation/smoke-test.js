/**
 * Smoke test para verificar que Playwright + Chromium funciona correctamente
 * Verifica que el navegador se pueda abrir y navegar
 */

const { chromium } = require('playwright');

async function smokeTest() {
  console.log('🔍 Iniciando smoke test de Playwright + Chromium...\n');
  
  let browser;
  try {
    // Iniciar browser en modo headless (para tests)
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    console.log('✅ Browser lanzado exitosamente');
    
    const page = await browser.newPage();
    
    // Navegar a una página simple
    await page.goto('https://www.google.com', { waitUntil: 'networkidle' });
    
    console.log('✅ Navegación a Google exitosa');
    
    // Verificar que el título existe
    const title = await page.title();
    console.log(`📄 Título de la página: "${title}"`);
    
    // Verificar que hay elementos en la página
    const links = await page.$$('a');
    console.log(`🔗 Enlaces encontrados: ${links.length}`);
    
    // Verificar que el selector básico funciona
    const h1 = await page.$('h1');
    console.log(`📝 Elemento h1 encontrado: ${h1 !== null}`);
    
    // Capturar screenshot para debugging
    await page.screenshot({ path: 'smoke-test-screenshot.png' });
    console.log('📸 Screenshot guardado');
    
    await browser.close();
    console.log('\n✅ Smoke test completado con éxito');
    
  } catch (error) {
    console.error('\n❌ Smoke test fallido:', error.message);
    process.exit(1);
  }
}

// Ejecutar test
smokeTest();
