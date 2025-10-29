import { BadRequestException } from '@nestjs/common';

export const CybridException = (error: any) => {
  const { url, body, headers } = error.request || {};

  console.error({ url, body, authorization: headers?.authorization });
  throw new BadRequestException({
    message: error.response?.error_message || error.message,
    status: 400,
  });
};
