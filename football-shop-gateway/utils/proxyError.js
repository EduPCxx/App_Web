const sendProxyError = (res, status, code) => {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.status(status).json({
    success: false,
    error: {
      code,
      message: code === 'UPSTREAM_TIMEOUT'
        ? 'El servicio no respondió a tiempo'
        : 'El servicio no está disponible temporalmente'
    }
  });
};

module.exports = { sendProxyError };
