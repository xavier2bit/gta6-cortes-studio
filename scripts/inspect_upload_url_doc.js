const https = require('https');

https.get('https://api.postforme.dev/docs', res => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const idx = body.indexOf('/v1/media/create-upload-url');
    if (idx !== -1) {
      console.log('Snippet around /v1/media/create-upload-url:');
      console.log(body.slice(idx - 100, idx + 1000));
    }
  });
});
