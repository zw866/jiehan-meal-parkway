# -*- coding: utf-8 -*-
"""
杰涵官网 · 留言表单邮件转发服务
================================
作用：接收官网「留言咨询」表单提交，通过公司企业邮箱 SMTP 直接发送到指定收件邮箱。
依赖：仅 Python 3.8+ 标准库，无需 pip 安装任何东西。

使用步骤（详见同目录《部署说明-给运维.md》）：
  1. 填写下方【邮箱配置】5 个值
  2. 运行:  python3 contact-server.py
  3. Nginx 将 /api/contact 反向代理到 127.0.0.1:8901
  4. 前端 script.js 中 FORM_ENDPOINT 改为 '/api/contact'
"""

import json
import smtplib
import time
from collections import defaultdict
from email.header import Header
from email.mime.text import MIMEText
from email.parser import BytesParser
from email.policy import default as email_default_policy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

# ==============================================================
# 【邮箱配置】以下 5 项由运维填写 —— 填完即可用
# ==============================================================
SMTP_HOST = "smtp.qiye.163.com"    # 网易企业邮箱（已按 shjhsh.com 的 MX 记录确认）
SMTP_PORT = 465                    # SSL 端口
SMTP_USER = "jh_web@shjhsh.com"    # 发信邮箱账号
SMTP_PASS = ""                     # ← 唯一要填的：jh_web@shjhsh.com 的「客户端授权码」
                                   #   获取方法：登录 qiye.163.com → 设置 → 客户端设置 →
                                   #   开启「客户端授权密码」→ 生成授权码填到这里（不是邮箱登录密码）
MAIL_TO   = "jh_web@shjhsh.com"    # 接收留言的邮箱；想同时抄送给其他人可用英文逗号追加，
                                   #   例如 "jh_web@shjhsh.com,sales@shjhsh.com"

LISTEN_PORT = 8901  # 本服务监听端口（仅本机，由 Nginx 转发，一般不用改）
# ==============================================================

# 每个 IP 每小时最多提交次数（防恶意刷表单）
RATE_LIMIT_PER_HOUR = 5
# 全站每天最多发信总量（防换 IP 刷爆邮箱；正常客户留言远达不到这个数）
DAILY_TOTAL_LIMIT = 100
_submit_log = defaultdict(list)
_daily = {"day": "", "count": 0}

# 各字段最大长度（超出直接截断，防超长垃圾内容）
FIELD_MAX = {"公司名称": 100, "联系人": 50, "联系电话": 30, "合作意向": 50, "留言内容": 2000}


def _sanitize(fields):
    """截断超长字段，去除换行/控制字符（防邮件头注入）。留言内容保留换行。"""
    clean = {}
    for key, limit in FIELD_MAX.items():
        v = fields.get(key, "")[:limit]
        if key == "留言内容":
            v = "".join(ch for ch in v if ch >= " " or ch == "\n")
        else:
            v = "".join(ch for ch in v if ch >= " ")
        clean[key] = v.strip()
    clean["_gotcha"] = fields.get("_gotcha", "")
    return clean


def _daily_exceeded():
    today = time.strftime("%Y-%m-%d")
    if _daily["day"] != today:
        _daily["day"], _daily["count"] = today, 0
    if _daily["count"] >= DAILY_TOTAL_LIMIT:
        return True
    _daily["count"] += 1
    return False


def _parse_form(handler):
    """解析表单：兼容 multipart/form-data（前端 FormData）与 urlencoded。"""
    length = int(handler.headers.get("Content-Length", 0))
    if length <= 0 or length > 100_000:  # 大于 100KB 视为异常
        return None
    body = handler.rfile.read(length)
    ctype = handler.headers.get("Content-Type", "")

    fields = {}
    if ctype.startswith("multipart/form-data"):
        msg = BytesParser(policy=email_default_policy).parsebytes(
            b"Content-Type: " + ctype.encode() + b"\r\n\r\n" + body
        )
        for part in msg.iter_parts():
            name = part.get_param("name", header="content-disposition")
            if name:
                raw = part.get_payload(decode=True)  # 取原始字节，按 UTF-8 解码（浏览器表单均为 UTF-8）
                fields[name] = (raw or b"").decode("utf-8", "replace").strip()
    elif ctype.startswith("application/x-www-form-urlencoded"):
        for k, v in parse_qs(body.decode("utf-8", "replace")).items():
            fields[k] = v[0].strip()
    return fields


def _rate_limited(ip):
    now = time.time()
    _submit_log[ip] = [t for t in _submit_log[ip] if now - t < 3600]
    if len(_submit_log[ip]) >= RATE_LIMIT_PER_HOUR:
        return True
    _submit_log[ip].append(now)
    return False


def _send_mail(fields):
    company = fields.get("公司名称", "")
    contact = fields.get("联系人", "")
    lines = ["官网收到新的客户留言：", ""]
    for key in ("公司名称", "联系人", "联系电话", "合作意向", "留言内容"):
        lines.append(f"{key}：{fields.get(key, '') or '（未填写）'}")
    lines += ["", f"提交时间：{time.strftime('%Y-%m-%d %H:%M:%S')}",
              "—— 本邮件由官网留言系统自动发送"]

    msg = MIMEText("\n".join(lines), "plain", "utf-8")
    msg["Subject"] = Header(f"【官网留言】{company} - {contact}", "utf-8")
    msg["From"] = SMTP_USER
    msg["To"] = MAIL_TO

    recipients = [x.strip() for x in MAIL_TO.split(",") if x.strip()]
    if SMTP_PORT == 465:
        server = smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=15)
    else:
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15)
        server.starttls()
    try:
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, recipients, msg.as_string())
    finally:
        server.quit()


class ContactHandler(BaseHTTPRequestHandler):
    server_version = "JiehanContact/1.0"

    def _reply(self, code, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path.rstrip("/") != "/api/contact":
            return self._reply(404, {"ok": False, "error": "not found"})

        if not all([SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_TO]):
            print("[错误] 邮箱配置未填写完整，请编辑本文件顶部【邮箱配置】部分。")
            return self._reply(500, {"ok": False, "error": "server not configured"})

        ip = self.headers.get("X-Real-IP") or self.client_address[0]
        if _rate_limited(ip):
            return self._reply(429, {"ok": False, "error": "too many requests"})

        try:
            fields = _parse_form(self)
        except Exception:
            fields = None
        if not fields:
            return self._reply(400, {"ok": False, "error": "bad request"})

        # 蜜罐字段有值 = 机器人，假装成功并丢弃
        if fields.get("_gotcha"):
            return self._reply(200, {"ok": True})

        fields = _sanitize(fields)

        # 必填校验
        if not (fields.get("公司名称") and fields.get("联系人") and fields.get("联系电话")):
            return self._reply(400, {"ok": False, "error": "missing fields"})

        # 全站日发信总量保险丝
        if _daily_exceeded():
            print("[熔断] 当日发信量已达上限，本次提交未转发。")
            return self._reply(429, {"ok": False, "error": "daily limit"})

        try:
            _send_mail(fields)
        except Exception as e:
            print(f"[发信失败] {e}")
            return self._reply(500, {"ok": False, "error": "mail failed"})

        print(f"[已转发] {fields.get('公司名称')} / {fields.get('联系人')} / {fields.get('联系电话')}")
        return self._reply(200, {"ok": True})

    def log_message(self, fmt, *args):  # 精简访问日志
        pass


if __name__ == "__main__":
    if not all([SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_TO]):
        print("⚠️  提醒：【邮箱配置】尚未填写，服务可以启动但无法发信。")
    print(f"杰涵留言转发服务已启动 → http://127.0.0.1:{LISTEN_PORT}/api/contact")
    ThreadingHTTPServer(("127.0.0.1", LISTEN_PORT), ContactHandler).serve_forever()
