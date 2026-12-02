"""IPO fee benchmark: use verified actual total acquisition, never assume statutory percentages apply."""
def fee_rates(fee, offering, mandatory, additional, base, performance_kind, disclosed=None, cap=None):
    if any(v is None for v in (fee,offering,mandatory,additional)):
        return dict(effective=None, gap=None, performance=None, remark="분모 추가 검토")
    denominator=offering+mandatory+additional
    if denominator<=0: raise ValueError("invalid acquisition total")
    effective=fee/denominator*100
    gap=effective-base if base is not None else None
    remark=""
    if performance_kind in ("fixed","none"):
        performance=0 if performance_kind=="none" else disclosed
        if performance is None or gap is None or abs(gap-performance)>0.005: remark="추가 검토"
    elif performance_kind=="optional":
        performance=gap if gap is not None and gap>=-0.000001 else None
        if performance is not None: performance=max(0,performance)
        if performance is None or (cap is not None and performance>cap+0.005): remark="추가 검토"
    else:
        performance=None
        remark="추가 검토"
    return dict(denominator=denominator,effective=effective,gap=gap,performance=performance,remark=remark)
if __name__=="__main__":
    a=fee_rates(1746495872,42240000000,999996800,422400000,3,"fixed",1)
    assert abs(a["effective"]-4)<1e-9 and a["remark"]==""
    assert fee_rates(520,10000,0,0,5,"optional")["performance"]>0
    assert fee_rates(520,10000,0,0,5,"none")["remark"]=="추가 검토"
    assert fee_rates(520,10000,None,0,5,"optional")["effective"] is None
