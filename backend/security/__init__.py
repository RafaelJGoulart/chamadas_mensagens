"""Segurança HTTP do backend.

Hoje contém apenas a proteção CSRF (sessão local, sem login). Este pacote é
o ponto de entrada para a futura camada de autenticação/autorização, mantida
separada das regras de negócio em ``services/``.
"""
from security.csrf import token_csrf, validar_csrf

__all__ = ["token_csrf", "validar_csrf"]
