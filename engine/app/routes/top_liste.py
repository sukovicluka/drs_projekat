from flask import Blueprint
from flask_jwt_extended import jwt_required

from ..services import top_liste

top_liste_bp = Blueprint("top_liste", __name__)


@top_liste_bp.get("/lokacije")
@jwt_required()
def najpopularnije_lokacije():
    return {"lokacije": top_liste.najpopularnije_lokacije()}


@top_liste_bp.get("/autori")
@jwt_required()
def top_autori():
    return {"autori": top_liste.top_autori()}
