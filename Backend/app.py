import base64
import json
from os import environ as env
from urllib.parse import urlparse

from dotenv import load_dotenv
from flask import Flask, after_this_request, redirect, request, jsonify
from flask_cors import CORS
from datetime import timedelta

from flask_jwt_extended import JWTManager, create_access_token

from auth0_server_python.auth_server.server_client import ServerClient
from auth0_server_python.auth_types import LogoutOptions, StartInteractiveLoginOptions, StateData, TransactionData
from auth0_server_python.store.abstract import AbstractDataStore

from routes.auth import auth_bp
from routes.admin import admin_bp
from routes.entradas import entradas_bp
from routes.partidos import partidos_bp
from controllers.auth import handle_oauth_user
from routes.estadisticas import estadisticas_bp

load_dotenv()

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = env.get("JWT_SECRET_KEY")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=8)

CORS(app)
JWTManager(app)


class CookieStore(AbstractDataStore):
    def __init__(self, secret, cookie_name, max_age, model):
        super().__init__({"secret": secret})
        self.cookie_name = cookie_name
        self.max_age = max_age
        self.model = model

    async def set(self, identifier, state, **_):
        @after_this_request
        def apply(response):
            data = state.model_dump() if hasattr(state, "model_dump") else state
            response.set_cookie(
                self.cookie_name,
                self.encrypt(identifier, data),
                httponly=True,
                samesite="Lax",
                secure=not env.get("APP_BASE_URL", "").startswith("http://"),
                max_age=self.max_age,
            )
            return response

    async def get(self, identifier, options=None):
        try:
            encrypted = options["request"].cookies.get(self.cookie_name)
            return self.model.model_validate(self.decrypt(identifier, encrypted)) if encrypted else None
        except Exception:
            app.logger.warning("Failed to decrypt cookie %s", self.cookie_name, exc_info=True)
            return None

    async def delete(self, *_, **__):
        @after_this_request
        def apply(response):
            response.delete_cookie(self.cookie_name)
            return response


def auth0_client():
    session_secret = env.get("AUTH0_SECRET")
    return ServerClient(
        domain=env.get("AUTH0_DOMAIN"),
        client_id=env.get("AUTH0_CLIENT_ID"),
        client_secret=env.get("AUTH0_CLIENT_SECRET"),
        redirect_uri=env.get("APP_BASE_URL") + "/callback",
        authorization_params={"scope": "openid profile email"},
        secret=session_secret,
        state_store=CookieStore(session_secret, "_a0_session", 259200, StateData),
        transaction_store=CookieStore(session_secret, "_a0_tx", 300, TransactionData),
    )


@app.route("/login")
async def login():
    try:
        url = await auth0_client().start_interactive_login(
            options=StartInteractiveLoginOptions(
                authorization_params={**dict(request.args), "prompt": "login"},
            ),
            store_options={"request": request},
        )
        return redirect(url)
    except Exception as e:
        app.logger.exception("Login error")
        return jsonify({"error": str(e), "type": type(e).__name__}), 500


@app.route("/callback")
async def callback():
    try:
        result = await auth0_client().complete_interactive_login(
            url=request.url, store_options={"request": request},
        )
        profile = result.get("state_data", {}).get("user", {})

        user, error = handle_oauth_user(profile)
        if error:
            return jsonify({"error": error}), 400

        token = create_access_token(identity=user["mail"], additional_claims={"rol": user["rol"]})
        user_b64 = base64.urlsafe_b64encode(json.dumps(user).encode()).decode()
        frontend_url = env.get("FRONTEND_URL", "http://localhost:5173")
        return redirect(f"{frontend_url}/auth-callback?token={token}&user={user_b64}")

    except Exception as e:
        app.logger.exception("Callback error")
        return jsonify({"error": str(e), "type": type(e).__name__}), 400


@app.route("/logout")
async def logout():
    url = await auth0_client().logout(
        options=LogoutOptions(return_to=env.get("FRONTEND_URL", "http://localhost:5173")),
        store_options={"request": request},
    )
    return redirect(url)


app.register_blueprint(auth_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(entradas_bp)
app.register_blueprint(partidos_bp)
app.register_blueprint(estadisticas_bp)

if __name__ == "__main__":
    url = urlparse(env.get("APP_BASE_URL", "http://localhost:5000"))
    app.run(host=url.hostname, port=url.port or 5000, debug=env.get("FLASK_DEBUG", "false").lower() == "true")
