#!/usr/bin/env python3
"""Test server for test_js_eventsource: Server-Sent Events (text/event-stream) by hand, with chunked encoding.

GET /eventos (first time, no Last-Event-ID): a comment, a message in two data lines, an event "saludo" with id 7,
retry: 100, then a message split across two chunks, and the connection closes (the client must reconnect).
GET /eventos with Last-Event-ID: a message "reconectado:<id>" and, after it, an event "fin".
GET /texto: Content-Type text/plain (the client must fail and not reconnect).
GET /otro: Access-Control-Allow-Origin missing (a page from another origin must fail).
"""
import socketserver
import sys
import time


def trozo(b):
    return b"%x\r\n" % len(b) + b + b"\r\n"


class Handler(socketserver.BaseRequestHandler):
    def handle(self):
        self.request.settimeout(20)
        req = b""
        while b"\r\n\r\n" not in req:
            t = self.request.recv(4096)
            if not t:
                return
            req += t
        lineas = req.split(b"\r\n\r\n")[0].decode("latin-1").split("\r\n")
        ruta = lineas[0].split(" ")[1]
        h = {}
        for l in lineas[1:]:
            k, _, v = l.partition(":")
            h[k.strip().lower()] = v.strip()
        tipo = "text/plain" if ruta == "/texto" else "text/event-stream; charset=utf-8"
        cab = "HTTP/1.1 200 OK\r\nContent-Type: " + tipo + "\r\nCache-Control: no-cache\r\nTransfer-Encoding: chunked\r\n"
        if ruta != "/otro":
            cab += "Access-Control-Allow-Origin: *\r\n"
        self.request.sendall((cab + "\r\n").encode())
        if ruta == "/texto" or ruta == "/otro":
            self.request.sendall(trozo(b"data: no\n\n") + b"0\r\n\r\n")
            return
        ultimo = h.get("last-event-id")
        if ultimo is None:
            self.request.sendall(trozo(b"\xef\xbb\xbf: comentario\n\ndata: uno\ndata: dos\n\n"))
            time.sleep(0.1)
            self.request.sendall(trozo(b"event: saludo\nid: 7\r\ndata: hola \xc3\xb1\r\n\r\nretry: 100\n\n"))
            time.sleep(0.1)
            self.request.sendall(trozo(b"data: par") + trozo(b"tido\n\n") + b"0\r\n\r\n")
        else:
            self.request.sendall(trozo(("data: reconectado:" + ultimo + "\n\nevent: fin\ndata: x\n\n").encode()))
            time.sleep(5)
            self.request.sendall(b"0\r\n\r\n")


socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
