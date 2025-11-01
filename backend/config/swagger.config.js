import swaggerJsdoc from 'swagger-jsdoc'
import { config } from './app.config.js'

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Green Video CapCut API',
      version: '1.0.0',
      description: '🚀 API Server cho automation CapCut video editing'
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server'
      },
      {
        url: '/',
        description: 'API Server'
      }
    ],
    components: {
      securitySchemes: {
        AdminApiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Admin-Key',
          description: 'Admin API Key for protected endpoints'
        }
      },
      schemas: {
        // Error Schema
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            message: {
              type: 'string',
              description: 'Detailed error description'
            },
            stack: {
              type: 'string',
              description: 'Error stack trace (development only)'
            }
          }
        },

        // Success Response Schema
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Operation completed successfully'
            },
            data: {
              type: 'object',
              description: 'Response data'
            }
          }
        }
      },

      responses: {
        BadRequest: {
          description: 'Bad Request',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        InternalError: {
          description: 'Internal Server Error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'CustomCapcut',
        description: 'API endpoints for CustomCapcut page functionality'
      },
      {
        name: 'TemplateCapcut',
        description: 'API endpoints for TemplateCapcut page functionality'
      },
      {
        name: 'EffectCapcut',
        description:
          'API endpoints for EffectCapcut page - manage effects, transitions, and animations'
      },
      {
        name: 'WishlistCapcut',
        description:
          'API endpoints for managing wishlists - save favorite effects, transitions, and animations'
      },
      {
        name: 'RequestLogs',
        description: 'API endpoints for tracking and monitoring request logs with UUID'
      },
      {
        name: 'UpdateVersion',
        description: 'API endpoints for updating the CapCut template version'
      }
    ]
  },
  apis: ['./server.js', './src/routes/*.js']
}

export const specs = swaggerJsdoc(options)
