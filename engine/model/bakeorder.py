"""The order in which furniture pieces are stored. bake.py and export.py must agree on it, so it lives in one place."""
def prop_iter(u):
    for m in u.props: yield m,u.props[m]
    for d in u.dyn:
        for m in d["parts"]: yield m,d["parts"][m]
