# 阈值政企数实情报自治套件 · 中文规范总索引

- [可复算的公开数据决策案例](evidence.md)
- [定位与防回潮规范](positioning.md)
- [标准执行流程](workflow.md)（4 阶段零出域流水线 · 有效变更发布 · 跨设备迁移）
- [跨会话资产自增长契约](growth.md)
- [套件脉搏与做梦契约](pulse.md)

## 快速命令

~~~sh
npm --prefix suites/threshold-intel-suite run pipeline -- status
npm --prefix suites/threshold-intel-suite run cleanroom
npm --prefix suites/threshold-intel-suite run publish:pages
npm --prefix suites/threshold-intel-suite run publish:tencent
~~~

## 发布目标

- GitHub Pages：https://yuxuan6426.github.io/threshold-cockpit/ （净室静态副本，零原始数据出域）
- 腾讯云：SCF Web 函数静态处理器 + EdgeOne / COS 部署清单
- 本地目录：`--target local-dir --out-dir <dir>`
