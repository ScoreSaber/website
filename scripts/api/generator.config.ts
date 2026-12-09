import type { GenerateApiConfiguration } from 'swagger-typescript-api';

const config: Partial<GenerateApiConfiguration['config']> = {
   primitiveTypeConstructs: (constructs) => ({
      ...constructs,
      string: {
         'date-time': 'Date'
      }
   }),
   moduleNameFirstTag: true,
   extractRequestParams: true,
   extractRequestBody: true,
   httpClientType: 'fetch',
   disableThrowOnError: false,
   hooks: {
      onCreateRouteName: (routeNameInfo) => ({
         ...routeNameInfo,
         original: routeNameInfo.original.replaceAll('Pp', 'PP'),
         usage: routeNameInfo.usage.replaceAll('Pp', 'PP')
      }),
      onFormatTypeName: (typeName) => typeName.replaceAll('Pp', 'PP')
   }
};

export default config;
