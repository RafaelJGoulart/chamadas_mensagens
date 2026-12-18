"""Token e validação CSRF (usuário único local, sem login).

A sessão do Flask guarda apenas o token. Requisições que mudam estado
(POST, PUT, PATCH, DELETE) precisam enviar o mesmo valor no formulário
(campo ``csrf_token``) ou no cabeçalho ``X-CSRF-Token``.
"""
import base64
import hmac
import secrets

from flask import abort, request, session


def token_csrf():
    """Devolve o token da sessão, criando-o na primeira chamada."""
    if "_csrf" not in session:
        session["_csrf"] = base64.urlsafe_b64encode(secrets.token_bytes(24)).decode()
    return session["_csrf"]


def validar_csrf():
    """Aborta com 400 quando o token não confere."""
    if request.method not in ("POST", "PUT", "PATCH", "DELETE"):
        return None
    enviado = (
        request.form.get("csrf_token")
        or request.headers.get("X-CSRF-Token", "")
        or ""
    )
    esperado = session.get("_csrf", "")
    if not esperado or not hmac.compare_digest(enviado, esperado):
        abort(400)
    return None
