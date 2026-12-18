"""Adaptadores entre JSON e os validadores que esperam `request.form`."""


class FormJSON:
    """Imita um formulário HTML para reaproveitar os validadores existentes.

    - `None` vira string vazia;
    - `True` vira ``"on"`` e `False` vira string vazia, como um checkbox.
    """

    def __init__(self, dados):
        self.dados = dados or {}

    def get(self, chave, padrao=""):
        valor = self.dados.get(chave, padrao)
        if valor is None:
            return ""
        if isinstance(valor, bool):
            return "on" if valor else ""
        return str(valor)
