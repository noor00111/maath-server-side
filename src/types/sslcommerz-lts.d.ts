declare module "sslcommerz-lts" {
  type Reply = Record<string, unknown> | Error;

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: Record<string, string | number>): Promise<Reply>;
    validate(data: { val_id: string }): Promise<Reply>;
  }
}
