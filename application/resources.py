from flask_restful import Api, Resource, reqparse
from .models import *
from flask_security import auth_required, roles_required
import datetime

api = Api()

def roles_list(roles):
    role_list = []
    for role in roles:
        role_list.append(role.name)
    return role_list

parser = reqparse.RequestParser()

parser.add_argument('full_name')
parser.add_argument('amount')
parser.add_argument('payment_type')
parser.add_argument('transaction_id')    
parser.add_argument('payment_date')

class TransApi(Resource):
    @auth_required('token')
    @roles_required('user','admin')
    def get(self):
        transaction = []
        trans_json = []
        if "admin" in roles_list(current_user.roles):
            transaction = Transaction.query.all()
        else:
            transaction = current_user.trans
        for trans in transaction:
            this_trans = {}
            this_trans["id"] = trans.id
            this_trans["full_name"] = trans.full_name
            this_trans["amount"] = trans.amount
            this_trans["payment_type"] = trans.payment_type
            this_trans["transaction_id"] = trans.transaction_id
            this_trans["payment_date"] = trans.payment_date
            trans_json.append(this_trans)

        if trans_json:
            return trans_json
        
        return {"message": "No transactions found"}, 404
    
    @auth_required('token')
    @roles_required('user')
    def post(self):
        args = parser.parse_args()
        try:
            new_trans = Transaction(full_name=args['full_name'], amount=args['amount'], payment_type=args['payment_type'], transaction_id=args['transaction_id'], payment_date=args['payment_date'])
            db.session.add(new_trans)
            db.session.commit()
            return {"message": "Transaction added successfully"}, 201
        except:
            return {"message": "One or more fields missing"}, 500

api.add_resource(TransApi, '/api/get', '/api/create')

