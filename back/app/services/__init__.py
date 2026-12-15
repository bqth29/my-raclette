"""Logique métier. Chaque fonction reçoit une session SQLAlchemy et l'utilisateur qui agit ;
elle lève des `DomainError` et ne valide jamais la transaction (c'est le rôle de la route)."""
