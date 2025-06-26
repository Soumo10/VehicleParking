from flask import current_app as app,jsonify,request
from flask_security import hash_password,auth_required, roles_required, current_user
from application import datastore
from .database import db
from .models import *


@app.route('/api/admin')
@auth_required('token') # Takes care of authentication
@roles_required('admin') # Takes care of authorization/RBAC
def admin_home():
    return jsonify({
        "message": "Admin logged in successfully"
    })


@app.route('/api/home')
@auth_required('token')
@roles_required('user')
def user_home():
    user = current_user
    return jsonify({
        "email": user.email,
        "full_name": user.full_name,
        "password": user.password,
        "address": user.address,
        "pincode": user.pincode
    })

@app.route('/api/register', methods = ['POST'])
def create_user():
    credentials = request.get_json()
    if not datastore.find_user(email=credentials['email']):
            user_role = datastore.find_or_create_role(name='user', description='General user Of App')
            app.security.datastore.create_user(email=credentials['email'], 
                                full_name=credentials['full_name'], 
                                password=hash_password(credentials['password']),
                                roles=[user_role])

            db.session.commit()
            return jsonify({
                "message": "User created successfully"
            }),201
    
    return jsonify({
        "message": "User already exists!"
    }),400


