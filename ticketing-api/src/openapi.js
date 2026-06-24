function generateOpenApiDocument() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Ticketing API',
      version: '1.0.0',
      description: 'API REST per la gestione di progetti, ticket e commenti'
    },
    servers: [{ url: 'http://localhost:3000', description: 'Sviluppo locale' }],
    tags: [
      { name: 'Auth',     description: 'Registrazione, login, token e utenti' },
      { name: 'Projects', description: 'Gestione progetti' },
      { name: 'Members',  description: 'Membri dei progetti' },
      { name: 'Tickets',  description: 'Ticket dei progetti' },
      { name: 'Comments', description: 'Commenti sui ticket' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: { error: { type: 'string' } },
          example: { error: 'Messaggio di errore.' }
        },
        ValidationError: {
          type: 'object',
          properties: {
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  message: { type: 'string' },
                  path: { type: 'array', items: { type: 'string' } }
                }
              }
            }
          },
          example: { errors: [{ message: 'La password deve essere di almeno 8 caratteri', path: ['password'] }] }
        },
        LoginResponse: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' }
          },
          example: {
            id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJhMWIyYzNkNCIsImlhdCI6MTcxNjAwMDAwMH0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
            refreshToken: 'dGhpcyBpcyBhIHJlZnJlc2ggdG9rZW4gZXhhbXBsZQ=='
          }
        },
        RefreshResponse: {
          type: 'object',
          properties: { accessToken: { type: 'string' } },
          example: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJhMWIyYzNkNCIsImlhdCI6MTcxNjAwMDAwMH0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c' }
        },
        RegisterResponse: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string' }
          },
          example: { id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', name: 'Mario Rossi', email: 'mario@example.com' }
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true }
          },
          example: { id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901', name: 'Progetto Alpha', description: 'Sistema di ticketing interno' }
        },
        Ticket: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            description: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['open', 'in_progress', 'closed'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
            assigneeId: { type: 'string', format: 'uuid', nullable: true },
            projectId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' }
          },
          example: { id: 'd4e5f6a7-b8c9-0123-defa-234567890123', title: 'Bug nel login', description: 'Il form non valida la email', status: 'open', priority: 'high', assigneeId: null, projectId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901', createdAt: '2026-06-20T10:00:00.000Z' }
        },
        Comment: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            body: { type: 'string' },
            ticketId: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' }
          },
          example: { id: 'e5f6a7b8-c9d0-1234-efab-345678901234', body: 'Ho riprodotto il bug.', ticketId: 'd4e5f6a7-b8c9-0123-defa-234567890123', userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', createdAt: '2026-06-20T11:30:00.000Z' }
        },
        UserPublic: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' }
          },
          example: { id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', name: 'Mario Rossi', email: 'mario@example.com' }
        }
      }
    },
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registra un nuovo utente',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', minLength: 1 }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 } } } } }
          },
          responses: {
            201: { description: 'Utente registrato', content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterResponse' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            422: { description: 'Email già in uso', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Effettua il login',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } }
          },
          responses: {
            200: { description: 'Token JWT restituiti', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Credenziali errate', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: "Rinnova l'access token",
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } } } }
          },
          responses: {
            200: { description: 'Nuovo access token', content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshResponse' } } } },
            401: { description: 'Refresh token non valido', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout: revoca il refresh token',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } } } }
          },
          responses: {
            204: { description: 'Logout effettuato' },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/auth/users/{id}': {
        get: {
          tags: ['Auth'],
          summary: 'Recupera le informazioni pubbliche di un utente per ID',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, description: 'UUID dell\'utente', schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Utente trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/UserPublic' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Utente non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects': {
        get: {
          tags: ['Projects'],
          summary: "Lista dei progetti dell'utente",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Lista progetti', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Project' }, example: [{ id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901', name: 'Progetto Alpha', description: 'Sistema di ticketing interno' }] } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        post: {
          tags: ['Projects'],
          summary: 'Crea un nuovo progetto',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 3 }, description: { type: 'string' } } } } }
          },
          responses: {
            201: { description: 'Progetto creato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Project' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}': {
        get: {
          tags: ['Projects'],
          summary: 'Dettaglio progetto',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Progetto trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Project' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        put: {
          tags: ['Projects'],
          summary: 'Aggiorna un progetto (solo owner)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string', minLength: 3 }, description: { type: 'string' } } } } }
          },
          responses: {
            200: { description: 'Progetto aggiornato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Project' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        delete: {
          tags: ['Projects'],
          summary: 'Elimina un progetto (solo owner)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            204: { description: 'Progetto eliminato' },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/my-role': {
        get: {
          tags: ['Projects'],
          summary: 'Restituisce il ruolo dell\'utente autenticato nel progetto',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: {
              description: 'Ruolo dell\'utente nel progetto',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      role: { type: 'string', enum: ['owner', 'member'] }
                    },
                    example: { role: 'member' }
                  }
                }
              }
            },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Non sei membro di questo progetto', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/members': {
        post: {
          tags: ['Members'],
          summary: 'Aggiunge un membro al progetto (solo owner)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['email', 'role'], properties: { email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['owner', 'member'] } } } } }
          },
          responses: {
            201: { description: 'Membro aggiunto', content: { 'application/json': { schema: { type: 'object', properties: { userId: { type: 'string', format: 'uuid' }, role: { type: 'string' } }, example: { userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', role: 'member' } } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/members/{userId}': {
        delete: {
          tags: ['Members'],
          summary: 'Rimuove un membro dal progetto (solo owner)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'userId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          responses: {
            204: { description: 'Membro rimosso' },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Membro non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/tickets': {
        get: {
          tags: ['Tickets'],
          summary: 'Lista ticket del progetto',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['open', 'in_progress', 'closed'] } },
            { name: 'priority', in: 'query', required: false, schema: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] } },
            { name: 'assigneeId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'page', in: 'query', required: false, schema: { type: 'integer', default: 1 } },
            { name: 'pageSize', in: 'query', required: false, schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            200: { description: 'Lista ticket paginata', content: { 'application/json': { schema: { type: 'object', properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Ticket' } }, pagination: { type: 'object', properties: { page: { type: 'number' }, pageSize: { type: 'number' }, totalItems: { type: 'number' }, totalPages: { type: 'number' } } } }, example: { data: [{ id: 'd4e5f6a7-b8c9-0123-defa-234567890123', title: 'Bug nel login', status: 'open', priority: 'high' }], pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 } } } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Progetto non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        post: {
          tags: ['Tickets'],
          summary: 'Crea un nuovo ticket',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['title', 'priority'], properties: { title: { type: 'string', minLength: 3 }, description: { type: 'string' }, priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] }, assigneeId: { type: 'string', format: 'uuid', nullable: true } } } } }
          },
          responses: {
            201: { description: 'Ticket creato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Ticket' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/tickets/{ticketId}': {
        get: {
          tags: ['Tickets'],
          summary: 'Dettaglio ticket',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          responses: {
            200: { description: 'Ticket trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Ticket' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Ticket non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        put: {
          tags: ['Tickets'],
          summary: 'Aggiorna un ticket',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { title: { type: 'string', minLength: 3 }, description: { type: 'string' }, status: { type: 'string', enum: ['open', 'in_progress', 'closed'] }, priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] }, assigneeId: { type: 'string', format: 'uuid', nullable: true } } } } }
          },
          responses: {
            200: { description: 'Ticket aggiornato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Ticket' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Ticket non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            422: { description: 'Transizione di stato non valida', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        delete: {
          tags: ['Tickets'],
          summary: 'Elimina (soft-delete) un ticket (solo owner)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          responses: {
            204: { description: 'Ticket eliminato' },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Ticket non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/tickets/{ticketId}/comments': {
        get: {
          tags: ['Comments'],
          summary: 'Lista commenti di un ticket',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'page', in: 'query', required: false, schema: { type: 'integer', default: 1 } },
            { name: 'pageSize', in: 'query', required: false, schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            200: { description: 'Lista commenti paginata', content: { 'application/json': { schema: { type: 'object', properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Comment' } }, pagination: { type: 'object', properties: { page: { type: 'number' }, pageSize: { type: 'number' }, totalItems: { type: 'number' }, totalPages: { type: 'number' } } } } } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Ticket non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        },
        post: {
          tags: ['Comments'],
          summary: 'Aggiunge un commento al ticket',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['body'], properties: { body: { type: 'string', minLength: 1 } } } } }
          },
          responses: {
            201: { description: 'Commento creato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Comment' } } } },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } } },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Ticket non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/projects/{id}/tickets/{ticketId}/comments/{commentId}': {
        delete: {
          tags: ['Comments'],
          summary: 'Elimina un commento (autore o owner)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'ticketId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'commentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
          ],
          responses: {
            204: { description: 'Commento eliminato' },
            401: { description: 'Non autenticato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            403: { description: 'Accesso negato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            404: { description: 'Commento non trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      }
    }
  };
}

module.exports = { generateOpenApiDocument };