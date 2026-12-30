/**
 * Script para buscar posts de recruiters en LinkedIn
 * Usa browser automation para navegar y extraer información
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Configuración
const LINKEDIN_URL = 'https://www.linkedin.com';
const OUTPUT_DIR = path.join(__dirname, '..', '..', 'recruiter-posts');

// Crear directorio de salida si no existe
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Función para extraer información de un post
async function extractPostInfo(page, postElement) {
  try {
    const postText = await postElement.textContent();
    const postUrl = postElement.getAttribute('href');
    
    // Extraer información del autor
    const authorElement = postElement.querySelector('.post-content__author');
    const authorName = authorElement ? await authorElement.textContent().trim() : 'Desconocido';
    
    // Extraer texto del post
    const postContent = postText.trim();
    
    return {
      url: postUrl,
      author: authorName,
      content: postContent,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error al extraer post:', error.message);
    return null;
  }
}

// Función principal para buscar posts
async function searchRecruiterPosts() {
  console.log('🔍 Buscando posts de recruiters en LinkedIn...\n');
  
  let browser;
  try {
    // Iniciar browser en modo headed para interacción
    browser = await chromium.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    console.log('✅ Browser lanzado en modo headed');
    
    const page = await browser.newPage();
    
    // Configurar viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    // Navegar a LinkedIn
    await page.goto(LINKEDIN_URL, { waitUntil: 'networkidle' });
    console.log('🌐 Navegando a LinkedIn...\n');
    
    // Buscar posts usando query booleana
    const searchUrl = `${LINKEDIN_URL}/search/posts?q=:(recruiter) OR :hiring`;
    await page.goto(searchUrl, { waitUntil: 'networkidle' });
    console.log('🔍 Buscando posts con query: :"(recruiter) OR :hiring"\n');
    
    // Esperar a que carguen los posts
    await page.waitForSelector('.post-content', { timeout: 10000 });
    console.log('⏳ Esperando a que carguen los posts...\n');
    
    // Extraer posts
    const posts = [];
    const postElements = await page.$$('.post-content');
    
    console.log(`📊 Encontrados ${postElements.length} posts\n`);
    
    for (let i = 0; i < Math.min(postElements.length, 10); i++) { // Limitar a 10 posts
      const post = await extractPostInfo(page, postElements[i]);
      if (post) {
        posts.push(post);
        console.log(`[${i + 1}/${postElements.length}] ${post.author}: ${post.content.substring(0, 100)}...`);
        
        // Guardar post en archivo
        const postFile = path.join(OUTPUT_DIR, `post-${i + 1}.json`);
        fs.writeFileSync(postFile, JSON.stringify(post, null, 2));
        console.log(`   📝 Guardado en ${postFile}`);
      }
    }
    
    await browser.close();
    console.log('\n✅ Búsqueda completada');
    console.log(`📁 Total de posts guardados: ${posts.length}`);
    
  } catch (error) {
    console.error('\n❌ Error durante la búsqueda:', error.message);
    process.exit(1);
  }
}

// Ejecutar búsqueda
searchRecruiterPosts();
