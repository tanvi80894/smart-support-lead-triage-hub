"""Flask application factory.  Run:  flask --app app run --debug   |  gunicorn app:app"""
import logging

import click
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

import os
from config import Config, ENV_PATH
from database import db
from routes import api
from seed import seed_demo


def create_app(overrides=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)
    if overrides:
        app.config.update(overrides)

    logging.basicConfig(level=app.config["LOG_LEVEL"], format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    key = app.config.get("GEMINI_API_KEY")
    app.logger.info("Gemini key: %s | .env file: %s (%s)", "LOADED (%d chars)" % len(key) if key else "MISSING",
                    "found" if os.path.exists(ENV_PATH) else "NOT FOUND", ENV_PATH)
    if not key:
        app.logger.warning("No GEMINI_API_KEY - inquiries will be saved as 'Needs Manual Review'. Run: python check_setup.py")
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    db.init_app(app)
    app.register_blueprint(api)

    with app.app_context():
        db.create_all()
        if app.config["SEED_DEMO_DATA"]:
            n = seed_demo()
            if n:
                app.logger.info("Seeded %d demo inquiries", n)

    @app.get("/")
    def index():
        return jsonify({"success": True, "data": {"service": "Smart Support & Lead Triage Hub API", "health": "/api/health"}})

    @app.errorhandler(HTTPException)
    def http_error(e):
        return jsonify({"success": False, "error": {"message": e.description if e.code != 413 else "Request body too large."}}), e.code

    @app.errorhandler(Exception)
    def unhandled(e):
        app.logger.exception("Unhandled error")
        return jsonify({"success": False, "error": {"message": "Something went wrong on our side."}}), 500

    @app.cli.command("seed")
    @click.option("--reset", is_flag=True, help="Delete all inquiries first")
    def seed_cmd(reset):
        click.echo(f"Seeded {seed_demo(reset=reset)} inquiries")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, port=5000)
