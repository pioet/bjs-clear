"use client";

import { ArrowUpRight, Github, Mail, MessageSquare } from "lucide-react";
import { BUILD_DATE } from "@/lib/build-info";

export function AboutView() {
  return (
    <div className="flex-1 flex flex-col bg-background overflow-y-auto">
      <div className="px-4 py-6 space-y-5">
        {/* 关于 */}
        <section>
          <h2 className="text-base font-bold text-foreground mb-3">关于</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            京铁门儿清是一款提供北京地铁站内设施信息的导航助手。通过精确到车门的对位指引，助您在复杂的车站中瞬时锁定换乘捷径、直达目标出口、秒寻应急设施。
          </p>
          <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
            <span>作者 pioet</span>
            <span>编译日期 {BUILD_DATE}</span>
          </div>
        </section>

        <section aria-label="项目与联系" className="space-y-3">
          <div className="divide-y overflow-hidden rounded-xl border bg-card">
            <a
              href="https://github.com/pioet/bjs-clear"
              target="_blank"
              rel="noopener noreferrer"
              className="row-action"
            >
              <Github className="size-5" />
              项目仓库
              <ArrowUpRight className="ml-auto size-4 text-muted-foreground" />
            </a>
            <a href="mailto:pioet@aliyun.com" className="row-action">
              <Mail className="size-5" />
              <span className="flex flex-wrap items-center gap-x-2">
                联系作者
                <span className="text-sm text-muted-foreground">pioet@aliyun.com</span>
              </span>
              <ArrowUpRight className="ml-auto size-4 text-muted-foreground" />
            </a>
          </div>
          <a
            href="https://m4m2asrw.jsjform.com/f/dmdeP4"
            target="_blank"
            rel="noopener noreferrer"
            className="primary-action"
          >
            <MessageSquare className="size-5" />
            问题反馈
            <ArrowUpRight className="size-4" />
          </a>
        </section>

        {/* 致谢 */}
        <section className="border-t border-border pt-5">
          <h2 className="text-base font-bold text-foreground mb-3">致谢</h2>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <span className="text-muted-foreground">•</span>
              <span>
                数据来源：
                <span className="text-foreground">
                  北京轨道交通乘换引导@金安桥到平安里，高德地图
                </span>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <span className="text-muted-foreground">•</span>
              <span>
                特别鸣谢：<span className="text-foreground">@-鴻菲-</span>
              </span>
            </p>
          </div>
        </section>

        {/* 声明 */}
        <section className="border-t border-border pt-5">
          <h2 className="text-base font-bold text-foreground mb-3">声明</h2>
          <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
            <p>
              本作品采用{" "}
              <span className="text-foreground font-medium">
                CC BY-NC-SA（署名-非商业性-相同方式共享）4.0
              </span>{" "}
              协议。
            </p>
            <p>
              本作品提供的信息仅供参考，不对因使用本作品信息造成的任何损失承担责任。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
