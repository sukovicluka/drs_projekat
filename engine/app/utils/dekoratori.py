from functools import wraps

from flask_jwt_extended import current_user, verify_jwt_in_request


def role_required(*uloge):
    """Dozvoljava pristup ruti samo prijavljenim korisnicima sa nekom od navedenih uloga.

    Primer: @role_required(Uloga.AUTOR) ili @role_required(Uloga.AUTOR, Uloga.ADMIN)
    """

    def dekorator(funkcija):
        @wraps(funkcija)
        def omotac(*args, **kwargs):
            verify_jwt_in_request()
            if current_user.uloga not in uloge:
                return {"error": "Nemate dozvolu za ovu akciju."}, 403
            return funkcija(*args, **kwargs)

        return omotac

    return dekorator
