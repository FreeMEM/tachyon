#!/usr/bin/env python3
"""Test server for test_js_websocket: a WebSocket server (RFC 6455) by hand.

After the handshake it sends a text message in two fragments ("hola " + "mundo") with a ping in between, then
answers each message from the client:
  text "origen"  -> text "origen:<Origin header>"
  text "cierra"  -> close frame 4000 "adios" (and waits for the client's close)
  other text     -> text "eco:<text>"
  binary         -> the same bytes reversed
  pong           -> text "pong:<payload>"
  close          -> the same close frame back, then the TCP connection is closed
Path /nows answers a plain 200 with a body; path /mal answers with a wrong Sec-WebSocket-Accept; if the client asks for subprotocol "chat", it gets it.
"""
import base64
import hashlib
import socketserver
import struct
import sys

GUID = b"258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


def frame(op, data, fin=True):
    n = len(data)
    b0 = (0x80 if fin else 0) | op
    if n < 126:
        cab = struct.pack("!BB", b0, n)
    elif n < 65536:
        cab = struct.pack("!BBH", b0, 126, n)
    else:
        cab = struct.pack("!BBQ", b0, 127, n)
    return cab + data


class Handler(socketserver.BaseRequestHandler):
    def recv_exact(self, n):
        b = b""
        while len(b) < n:
            t = self.request.recv(n - len(b))
            if not t:
                raise EOFError
            b += t
        return b

    def read_frame(self):
        b0, b1 = self.recv_exact(2)
        n = b1 & 127
        if n == 126:
            n = struct.unpack("!H", self.recv_exact(2))[0]
        elif n == 127:
            n = struct.unpack("!Q", self.recv_exact(8))[0]
        mask = self.recv_exact(4) if b1 & 0x80 else b"\0\0\0\0"
        data = bytes(c ^ mask[i & 3] for i, c in enumerate(self.recv_exact(n)))
        return b0 & 0x80, b0 & 15, bool(b1 & 0x80), data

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
        if ruta == "/nows":
            self.request.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhola!")
            return
        acepta = base64.b64encode(hashlib.sha1(h.get("sec-websocket-key", "").encode() + GUID).digest()).decode()
        if ruta == "/mal":
            acepta = base64.b64encode(b"x" * 20).decode()
        r = "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acepta
        if "chat" in [p.strip() for p in h.get("sec-websocket-protocol", "").split(",")]:
            r += "\r\nSec-WebSocket-Protocol: chat"
        self.request.sendall((r + "\r\n\r\n").encode())
        self.request.sendall(frame(1, b"hola ", fin=False) + frame(9, b"latido") + frame(0, b"mundo"))
        cerrando = False
        try:
            while True:
                fin, op, enmascarado, data = self.read_frame()
                if not enmascarado:
                    self.request.sendall(frame(1, b"sin mascara"))
                if op == 1:
                    t = data.decode("utf-8")
                    if t == "origen":
                        self.request.sendall(frame(1, ("origen:" + h.get("origin", "")).encode()))
                    elif t == "cierra":
                        self.request.sendall(frame(8, struct.pack("!H", 4000) + b"adios"))
                        cerrando = True
                    else:
                        self.request.sendall(frame(1, ("eco:" + t).encode("utf-8")))
                elif op == 2:
                    self.request.sendall(frame(2, data[::-1]))
                elif op == 10:
                    self.request.sendall(frame(1, b"pong:" + data))
                elif op == 8:
                    if not cerrando:
                        self.request.sendall(frame(8, data))
                    return
        except (EOFError, OSError):
            return


socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
