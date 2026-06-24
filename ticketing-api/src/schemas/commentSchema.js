const { z } = require('zod');
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi');

extendZodWithOpenApi(z);

const createCommentSchema = z.object({
  body: z.string().min(1).openapi({ example: 'Ho riprodotto il bug anche su Chrome.' })
}).openapi('CreateCommentInput');

module.exports = { createCommentSchema };
