const errorHandler = (error, _req, res, _next) => {
    if(error.name === 'SequelizeValidationError') {
        const errObj = {};
        error.errors.map(er => {
            errObj[er.path] = er.message;
        })
        return res.status(400).json(errObj);
    }
    if(error.name === 'SequelizeUniqueConstraintError'){
        return res.status(400).json({
            message: 'Ya existe un registro con esos datos',
            error: error.parent?.detail || error.message
        });
    }
    if(error.name === 'SequelizeForeignKeyConstraintError'){
        return res.status(400).json({
            message: error.message,
            error: error.parent.detail
        });
    }
    if(error.name === 'SequelizeDatabaseError'){
        return res.status(400).json({
            message: error.message
        });
    }
    console.error('ERROR 500:', error.message);
    console.error('Stack:', error.stack);
    return res.status(500).json({
        message: error.message,
        error: error
    });
}

module.exports = errorHandler;