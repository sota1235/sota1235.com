// 依存には cf を入れず、Workers Builds で `npx cf@1.1.0` を実行するため、`cf/config` は import しない
export default {
  worker: {
    name: 'sota1235-com',
    compatibilityDate: '2026-05-01',
    workersDev: true,
    assets: {
      notFoundHandling: '404-page',
    },
  },
}
