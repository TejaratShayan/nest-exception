import { OperationErrorDocs } from '../operation-error-docs.types';

/**
 * A small error document shaped like the generated one: a REST route, a GraphQL mutation, a
 * query with no devKeys, and devKeys with a fixed status, an unfixed status and no message.
 *
 * @returns A fresh document each call, so a test may change it.
 *
 * @example
 * const docs = makeOperationErrorDocs();
 * docs.rest['OrderController.cancelOrder'].codes; // ['COMMON_1001', 'ENC_1001', ...]
 */
export function makeOperationErrorDocs(): OperationErrorDocs {
  return {
    codes: {
      COMMON_1001: { status: null, message: '' },
      ENC_1001: { status: 404, message: 'مصوبه یافت نشد' },
      ENC_1003: { status: 404, message: 'خط‌مشی | زنجیره' },
      VLD_ENC_1001: { status: 400, message: 'شناسه مصوبه الزامی است' },
      CHR_1001: { status: 409, message: 'قاعده تکراری است' },
    },
    rest: {
      'OrderController.cancelOrder': {
        method: 'POST',
        path: 'order/cancel-order',
        codes: ['COMMON_1001', 'ENC_1001', 'ENC_1003', 'VLD_ENC_1001'],
      },
      'CoreProxyController.proxy': {
        method: 'ALL',
        path: '*',
        codes: ['ENC_1001'],
      },
    },
    graphql: {
      gateway_createAccessRule: {
        type: 'Mutation',
        handler: 'AccessRuleResolver.gateway_createAccessRule',
        codes: ['CHR_1001', 'VLD_ENC_1001'],
      },
      gateway_ping: {
        type: 'Query',
        handler: 'PingResolver.gateway_ping',
        codes: [],
      },
    },
  };
}
