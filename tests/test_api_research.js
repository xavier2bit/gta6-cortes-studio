const http = require('http');

// Simple integration test for server.js research endpoints
const serverProcess = require('child_process').spawn('node', ['server.js'], { stdio: 'pipe' });

setTimeout(() => {
  http.get('http://localhost:3333/api/research/categories', (res) => {
    let data = '';
    res.on('data', chunk => { data += chunk; });
    res.on('end', () => {
      console.log('GET /api/research/categories Status:', res.statusCode);
      const json = JSON.parse(data);
      console.log('Categories returned:', json.categories);

      // Next test GET /api/research/dossiers
      http.get('http://localhost:3333/api/research/dossiers', (res2) => {
        let data2 = '';
        res2.on('data', chunk => { data2 += chunk; });
        res2.on('end', () => {
          console.log('GET /api/research/dossiers Status:', res2.statusCode);
          const json2 = JSON.parse(data2);
          console.log('Dossiers count in API:', json2.count);

          // Next test GET /api/research/ranking
          http.get('http://localhost:3333/api/research/ranking?orderBy=views', (res3) => {
            let data3 = '';
            res3.on('data', chunk => { data3 += chunk; });
            res3.on('end', () => {
              console.log('GET /api/research/ranking Status:', res3.statusCode);
              const json3 = JSON.parse(data3);
              console.log('Ranking items returned from SQLite:', json3.count);

              // Next test GET /api/research/opportunity/7AuuyNkhVSo
              http.get('http://localhost:3333/api/research/opportunity/7AuuyNkhVSo', (res4) => {
                let data4 = '';
                res4.on('data', chunk => { data4 += chunk; });
                res4.on('end', () => {
                  console.log('GET /api/research/opportunity/7AuuyNkhVSo Status:', res4.statusCode);
                  const json4 = JSON.parse(data4);
                  console.log('Opportunity sheet generated for:', json4.ficha.id, '| Layout:', json4.ficha.ponto_6_potencial_corte_vertical.layout_sugerido.tipo_layout);
                  console.log('✅ Express Research & Hybrid API Verificada com Sucesso!');

                  serverProcess.kill();
                  process.exit(0);
                });
              });
            });
          });
        });
      });
    });
  }).on('error', (e) => {
    console.error('API Error:', e.message);
    serverProcess.kill();
    process.exit(1);
  });
}, 2000);
