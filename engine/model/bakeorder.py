def prop_iter(u):
    for m in u.props: yield m,u.props[m]
    for d in u.dyn:
        for m in d["parts"]: yield m,d["parts"][m]
