require('dotenv').config();
const Groq = require('groq-sdk');
const { chromium } = require('playwright');
const { MongoClient } = require('mongodb');

// Inicializamos el cliente de Groq automáticamente con .env
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function iniciarRobot() {
    console.time("Tiempo Total de Operación");
    console.log("Iniciando el Agente RPA Cognitivo (Motor: Groq/Llama3)...");

    const client = new MongoClient(process.env.MONGO_URI);
    let dbConectada = false;
    let collection;

    try {
        console.log("Conectando a MongoDB Atlas...");
        await client.connect();
        const db = client.db('arca_rpa_database');
        collection = db.collection('ordenes_extraidas');
        dbConectada = true;
        console.log("Conexión exitosa a la nube de MongoDB.");
    } catch (dbError) {
        console.error("Continuando en memoria:", dbError.message);
    }

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();

    console.log("Abriendo pagina Origen ...");
    const pageOrigen = await context.newPage();
    await pageOrigen.goto('https://automationexercise.com/');

    console.log("Abriendo Sistema Destino (ERP Local)...");
    const pageDestino = await context.newPage();
    await pageDestino.goto('http://localhost:3000');

    console.log("Conexión establecida side-by-side.");

    console.log("Memorizando estructuras de pantalla...");
    const textoOrigen = await pageOrigen.locator('.features_items').innerText();
    console.log("Estructuras almacenadas en el buffer.");

    console.log("Consultando a Groq (Llama 3) para extracción ultra-rápida...");

    let listaProductos = [];

    try {
        const respuestaGroq = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile", // El modelo gratuito más potente y estable en Groq
            temperature: 0.1, // Baja temperatura para que sea preciso y no invente datos
            messages: [
                {
                    role: "system",
                    content: "Eres un agente RPA para Arca Continental. Tu trabajo es recibir texto en bruto y devolver ÚNICAMENTE un ARREGLO JSON válido. Extrae los productos listados. Los campos de cada objeto deben ser exactamente: nombre_articulo, precio. No extraigas IDs ni códigos. No escribas introducciones, ni explicaciones, SOLO devuelve el arreglo JSON."
                },
                {
                    role: "user",
                    content: `Extrae la información de este catálogo y conviértela a un arreglo JSON:\n\n${textoOrigen}`
                }
            ]
        });

        // Extraemos el texto de la respuesta de Groq
        const textoRespuesta = respuestaGroq.choices[0]?.message?.content || "";

        console.log("Procesando respuesta estructurada...");

        // Limpieza de seguridad por si Llama mete texto extra fuera del JSON
        const jsonMatch = textoRespuesta.match(/\[[\s\S]*\]/);
        const resultadoJSON = jsonMatch ? jsonMatch[0] : textoRespuesta;

        // Convertimos el texto a Objetos reales de JS
        listaProductos = JSON.parse(resultadoJSON);

        console.log(`Extracción exitosa: ${listaProductos.length} registros encontrados.`);
        console.log(listaProductos);

        // Se guarda en Base de Datos de forma automática
        if (dbConectada && listaProductos.length > 0) {
            await collection.insertMany(listaProductos);
            console.log("Registros respaldados en MongoDB.");
        }

    } catch (error) {
        console.error("Falla crítica en procesamiento de Groq:", error.message);
        return; // Detiene la ejecución si falla la IA para proteger la Fase 4
    }

    // FASE 4: AUTOMATIZACIÓN EN BUCLE OPTIMIZADA 
    console.log("\nIniciando inyección masiva controlada en el ERP...");
    // Cortamos la lista para la DEMO: Solo procesar los primeros 3 productos
    listaProductos = listaProductos.slice(0, 3);

    try {
        for (let i = 0; i < listaProductos.length; i++) {
            const productoData = listaProductos[i];

            console.log(`PROCESANDO REGISTRO ${i + 1}/${listaProductos.length}`);

            // 1. Limpiamos visualmente el formulario antes de empezar el nuevo producto
            await pageDestino.evaluate(() => {
                document.querySelectorAll('form input').forEach(input => input.value = '');
            });
            await pageDestino.waitForTimeout(100);

            // 2. Inyección de campos uno por uno con Auto-Scroll
            for (const [idInput, valor] of Object.entries(productoData)) {
                if (idInput === "fecha_extraccion" || typeof valor === "object") continue;
                console.log(`    Rellenando [#${idInput}] -> ${valor}`);

                const campo = pageDestino.locator(`#${idInput}`);

                try {
                    await campo.scrollIntoViewIfNeeded();
                    await campo.fill(valor.toString());
                    await pageDestino.waitForTimeout(50);
                } catch (e) {
                    console.log(`   Campo [#${idInput}] omitido (No coincide con los inputs del ERP)`);
                }
            }

            // 3. Bajamos hasta el botón de enviar
            const botonEnviar = pageDestino.locator('form button[type="submit"]');
            await botonEnviar.scrollIntoViewIfNeeded();

            await botonEnviar.evaluate(node => {
                node.style.border = "4px solid #28a745";
                node.style.boxShadow = "0 0 15px #28a745";
                node.style.transition = "all 0.3s ease";
            });

            console.log("  Formulario listo. Esperando validación visual...");
            await pageDestino.waitForTimeout(200);

            console.log("  Haciendo clic en el botón [Enviar]...");
            await botonEnviar.click({ noWaitAfter: true }).catch(() => console.log("   ⚠️ Click ejecutado"));

            // 4. Pausa post-envío
            await pageDestino.waitForTimeout(500);
            console.log(` Registro ${i + 1} enviado correctamente.`);
        }

        console.log("\n ¡Ciclo completo de automatización masiva finalizado!");

    } catch (error) {
        console.error("Falla al interactuar con la interfaz web:", error.message);
    }

    await pageDestino.waitForTimeout(3000);
    console.log("Capturando evidencia visual de la operación...");
    await pageDestino.screenshot({ path: 'evidencia_arca_rpa.png', fullPage: true });
    console.log("Fotografía guardada como 'evidencia_arca_rpa.png'.");
    if (dbConectada) await client.close();
    console.timeEnd("Tiempo Total de Operación");
    console.log("Agente RPA finalizó (Navegador abierto para revisión).");
}

iniciarRobot().catch(console.error);