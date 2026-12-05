const https = require('https');

https.get('https://api.postforme.dev/docs', res => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const postIdx = body.indexOf('/v1/social-posts');
    if (postIdx !== -1) {
      console.log('Snippet around /v1/social-posts:');
      console.log(body.slice(postIdx - 100, postIdx + 1200));
    }
  });
});
