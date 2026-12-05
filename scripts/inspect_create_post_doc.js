const https = require('https');

https.get('https://api.postforme.dev/docs', res => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const idx = body.indexOf('&quot;/v1/social-posts&quot;:{&quot;post&quot;');
    if (idx !== -1) {
      console.log('Snippet of POST /v1/social-posts:');
      console.log(body.slice(idx, idx + 1500));
    }
  });
});
