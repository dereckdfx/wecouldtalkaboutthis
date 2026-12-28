// Return only the platform's country code. Never cache it across visitors.
module.exports = function region(req, res) {
  const code = req.headers['x-vercel-ip-country'];
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({ country: /^[A-Z]{2}$/.test(code) ? code : null });
};
