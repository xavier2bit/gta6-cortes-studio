const https = require('https');

https.get('https://api.postforme.dev/docs', res => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    // Procura links para spec
    const specMatch = body.match(/https?:\/\/[^\s"'<>]+\.(json|yaml)/i);
    console.log('Spec URL:', specMatch ? specMatch[0] : 'not found');

    // Procura por data-spec no HTML
    const dataSpec = body.match(/data-spec="([^"]+)"/);
    if (dataSpec) {
      console.log('Found data-spec attribute!');
      try {
        const spec = JSON.parse(dataSpec[1].replace(/&quot;/g, '"'));
        console.log('Endpoints:', Object.keys(spec.paths || {}));
      } catch (e) {
        console.log('Error parsing dataSpec:', e.message);
      }
    } else {
      // Procura por qualquer caminho /api/ ou /v1/
      const matches = body.match(/\/api\/[a-zA-Z0-9_\-\/]+/g) || body.match(/\/v1\/[a-zA-Z0-9_\-\/]+/g);
      console.log('Matches:', matches ? [...new Set(matches)] : 'none');
    }
  });
});
