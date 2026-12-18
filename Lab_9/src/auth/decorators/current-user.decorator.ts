import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * @CurrentUser()        — весь об'єкт req.user
 * @CurrentUser('id')    — окреме поле
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
