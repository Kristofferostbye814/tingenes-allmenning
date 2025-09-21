import firebase_admin
from firebase_admin import credentials, firestore

# Initialize the app with a service account, granting admin privileges
cred = credentials.ApplicationDefault()
firebase_admin.initialize_app(cred, {
    'projectId': 'skifter-dpp-pilot',
})

db = firestore.client()

doc_ref = db.collection(u'products_dpp').document(u'test-spyler-01')
doc_ref.update({
    u'status': u'IN_REPAIR'
})

print("Dokument oppdatert!")
